"""Writes the QR code of the app's address into src/3-tables/app-link.js.

    python3 tools/qr.py            # after changing APP_LINK in that file: writes the square again
    python3 tools/qr.py --show     # prints the square, changes nothing

The address is short and never changes while the app is open, so the app carries the finished square as a table
and has no code that makes QR codes. This file is that code. It needs Python alone.

What it makes: a standard QR code, in byte mode, at error correction level M (about 15% of the square can be
dirty or hidden and it still reads), in the smallest of the first six sizes that holds the address.
`tools/check.py` reads the square back the way a phone does, by its own separate code, so a mistake here shows there."""
import os
import re
import sys

TABLE = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'src', '3-tables', 'app-link.js')

# for each size (the standard calls it a version) at level M: how many blocks the message is cut into, how many
# bytes of message each block holds, and how many bytes of error correction follow each block
BLOCKS = {1: (1, 16, 10), 2: (1, 28, 16), 3: (1, 44, 26), 4: (2, 32, 18), 5: (2, 43, 24), 6: (4, 27, 16)}
LEVEL_M = 0                                   # how level M is written in the square's format bits

# ---- the arithmetic the error correction uses: bytes multiplied in the field GF(256) ----
EXP, LOG = [0] * 510, [0] * 256
value = 1
for power in range(255):
    EXP[power], LOG[value] = value, power
    value <<= 1
    if value & 0x100:
        value ^= 0x11D
for power in range(255, 510):
    EXP[power] = EXP[power - 255]


def times(a, b):
    return 0 if a == 0 or b == 0 else EXP[LOG[a] + LOG[b]]


def correction_bytes(message, count):
    """The Reed-Solomon bytes for one block: the remainder of the message divided by the standard's polynomial."""
    divisor = [1]
    for power in range(count):
        divisor = [a ^ times(b, EXP[power]) for a, b in zip(divisor + [0], [0] + divisor)]
    rest = [0] * count
    for byte in message:
        lead = byte ^ rest[0]
        rest = rest[1:] + [0]
        for i in range(count):
            rest[i] ^= times(divisor[i + 1], lead)
    return rest


def fixed_modules(version):
    """The squares every QR code of this size has in the same place: three corner targets and their margins, the two
    dotted timing lines, the small target near the fourth corner, and room for the format bits. Gives two grids:
    which squares are fixed, and which of those are dark."""
    size = 17 + 4 * version
    fixed = [[False] * size for _ in range(size)]
    dark = [[False] * size for _ in range(size)]

    def put(row, col, is_dark):
        if 0 <= row < size and 0 <= col < size:
            fixed[row][col], dark[row][col] = True, is_dark
    for i in range(size):                                                   # timing lines
        put(6, i, i % 2 == 0)
        put(i, 6, i % 2 == 0)
    for top, left in ((0, 0), (0, size - 7), (size - 7, 0)):                # corner targets with a light margin
        for r in range(-1, 8):
            for c in range(-1, 8):
                ring = max(abs(r - 3), abs(c - 3))
                put(top + r, left + c, ring != 2 and ring != 4)
    if version >= 2:                                                        # the small target
        for r in range(-2, 3):
            for c in range(-2, 3):
                put(size - 7 + r, size - 7 + c, max(abs(r), abs(c)) != 1)
    for i in range(9):                                                      # room for the format bits
        for row, col in ((8, i), (i, 8)):
            if not fixed[row][col]:
                put(row, col, False)
    for i in range(8):
        put(8, size - 1 - i, False)
        put(size - 1 - i, 8, False)
    put(size - 8, 8, True)                                                  # one square that is always dark
    return fixed, dark


def format_places(size):
    """Where the 15 format bits go, twice over: for bit 0 to bit 14, its (row, col) in each copy."""
    first = [(i, 8) for i in range(6)] + [(7, 8), (8, 8), (8, 7)] + [(8, 14 - i) for i in range(9, 15)]
    second = [(8, size - 1 - i) for i in range(8)] + [(size - 15 + i, 8) for i in range(8, 15)]
    return first, second


def format_bits(level, mask):
    """Level and mask as 15 bits: 5 of data, 10 of their own error correction, then the standard's fixed pattern."""
    data = level << 3 | mask
    rest = data
    for _ in range(10):
        rest = (rest << 1) ^ ((rest >> 9) * 0x537)
    return (data << 10 | rest) ^ 0x5412


MASKS = [lambda r, c: (r + c) % 2 == 0, lambda r, c: r % 2 == 0, lambda r, c: c % 3 == 0, lambda r, c: (r + c) % 3 == 0,
         lambda r, c: (r // 2 + c // 3) % 2 == 0, lambda r, c: r * c % 2 + r * c % 3 == 0,
         lambda r, c: (r * c % 2 + r * c % 3) % 2 == 0, lambda r, c: ((r + c) % 2 + r * c % 3) % 2 == 0]


def data_places(size, fixed):
    """The order the message's bits are laid in: up and down the square in columns two wide, from the right."""
    places, right = [], size - 1
    while right >= 1:
        if right == 6:                                                      # the timing line's column is skipped
            right = 5
        upward = (right + 1) & 2 == 0
        for step in range(size):
            row = size - 1 - step if upward else step
            for col in (right, right - 1):
                if not fixed[row][col]:
                    places.append((row, col))
        right -= 2
    return places


def penalty(grid):
    """The standard's score for how hard a square is to read. Lower is better: no long runs of one colour, no big
    blocks, nothing that looks like a corner target, and about half the squares dark."""
    size, score = len(grid), 0
    lines = [row for row in grid] + [[grid[r][c] for r in range(size)] for c in range(size)]
    for line in lines:
        run = 1
        for i in range(1, size):
            run = run + 1 if line[i] == line[i - 1] else 1
            score += 3 if run == 5 else 1 if run > 5 else 0
        text = ''.join('1' if x else '0' for x in line)
        for i in range(size - 10):
            if text[i:i + 11] in ('10111010000', '00001011101'):
                score += 40
    for r in range(size - 1):
        for c in range(size - 1):
            if grid[r][c] == grid[r][c + 1] == grid[r + 1][c] == grid[r + 1][c + 1]:
                score += 3
    dark = sum(sum(row) for row in grid)
    return score + 10 * (abs(dark * 20 - size * size * 10) // (size * size))


def encode(text):
    """The square for a piece of text, as rows of '1' (dark) and '0' (light)."""
    message = text.encode('utf-8')
    version = next((v for v, (blocks, each, _) in BLOCKS.items() if len(message) + 2 <= blocks * each), None)
    if version is None:
        raise SystemExit(f'"{text}" is {len(message)} bytes, too long for the six sizes this tool makes')
    blocks, each, extra = BLOCKS[version]
    bits = '0100' + format(len(message), '08b') + ''.join(format(b, '08b') for b in message)
    bits += '0' * min(4, blocks * each * 8 - len(bits))
    bits += '0' * (-len(bits) % 8)
    data = [int(bits[i:i + 8], 2) for i in range(0, len(bits), 8)]
    data += [(0xEC, 0x11)[i % 2] for i in range(blocks * each - len(data))]          # the standard's filler bytes
    cut = [data[i * each:(i + 1) * each] for i in range(blocks)]
    checks = [correction_bytes(block, extra) for block in cut]
    stream = [block[i] for i in range(each) for block in cut] + [block[i] for i in range(extra) for block in checks]
    stream_bits = ''.join(format(b, '08b') for b in stream)

    size = 17 + 4 * version
    fixed, dark = fixed_modules(version)
    places = data_places(size, fixed)
    stream_bits += '0' * (len(places) - len(stream_bits))                             # a few spare squares stay light
    best = None
    for mask, flips in enumerate(MASKS):
        grid = [row[:] for row in dark]
        for (row, col), bit in zip(places, stream_bits):
            grid[row][col] = (bit == '1') != flips(row, col)
        word = format_bits(LEVEL_M, mask)
        for copy in format_places(size):
            for i, (row, col) in enumerate(copy):
                grid[row][col] = bool(word >> i & 1)
        score = penalty(grid)
        if best is None or score < best[0]:
            best = (score, grid)
    return [''.join('1' if x else '0' for x in row) for row in best[1]]


def main():
    source = open(TABLE, encoding='utf-8').read()
    link = re.search(r"const APP_LINK = '([^']+)';", source).group(1)
    rows = encode(link)
    if '--show' in sys.argv:
        print(link)
        print('\n'.join(''.join('██' if x == '1' else '  ' for x in row) for row in rows))
        return
    table = 'const APP_LINK_QR = [\n' + ',\n'.join(f"  '{row}'" for row in rows) + '\n];'
    changed = re.sub(r'const APP_LINK_QR = \[[^\]]*\];', table, source)
    if changed != source:
        open(TABLE, 'w', encoding='utf-8').write(changed)
    print(f'{link}: a square {len(rows)} wide, {"written to" if changed != source else "already in"} src/3-tables/app-link.js')


if __name__ == '__main__':
    main()
