// the four parts of a day. The afternoon ends with the season, by the month: 6 PM from September to February,
// 7 PM from March to May, 8 PM from June to August. The first two show their high, the last two their low
const AFTERNOON_END_BY_SEASON = [18, 19, 20, 18];
// how far the curves and the rain and snow bars look ahead, in hours
const HOURS_AHEAD = 96;
// ---- the 96-hour charts. A strip down the left of each one holds its scale, so the hours line up from chart
// to chart. A chart that marks the high and low of its lines is at least as tall as on a phone, plus room
// under the lines for the numbers of the lows ----
const CHART_GUTTER = 34,
  CHART_MIN_HEIGHT = 84,
  CHART_MARKS_ROOM = 18;
// ---- the 14 days: days 8 to 14 come from computer models. They are asked for again every three hours, and
// two days more than the 14 are asked for, so a copy kept from yesterday still reaches day 14. A copy older
// than a day and a half no longer counts ----
const SECOND_WEEK_DAYS_ASKED = 16,
  SECOND_WEEK_ASK_AGAIN_MS = 3 * 36e5,
  SECOND_WEEK_KEPT_HOURS = 36;
// ---- the big number: the temperature right now, near you. Weather stations post anywhere from every 20
// minutes to once an hour, so between readings the number is worked out:
// each reading nearby is moved along by the forecast's change since it was taken, and the closest and newest
// count most. A reading under 15 minutes old from the closest station is shown as it is ----
const FRESH_READING_MS = 15 * 6e4,
  OLDEST_READING_MS = 100 * 6e4,
  NEAR_STATION_MILES = 12,
  STATION_REACH_MILES = 25;
// ---- the rest of today, corrected by the readings. When it is 5 degrees warmer than weather.gov said, the
// next hours are raised too: by the whole gap now, and by a smaller share each hour until it is gone ----
// GAP_KEPT_BY_HOUR: how much of the gap is still there that many hours later. From weather.gov's own past
// forecasts and the airports' readings in Minnesota and Wisconsin, in all four seasons (tools/fade.html)
// On 40 other days it took the average miss from 2.0 to 1.2 degrees an hour ahead, 2.0 to 1.5 two hours
// ahead, 2.0 to 1.7 at three and 2.1 to 1.9 at four. Past eight hours it no longer helped
const GAP_KEPT_BY_HOUR = [1, 0.8, 0.65, 0.55, 0.45, 0.35, 0.25, 0.2, 0.1, 0];
// ---- possible ice: rain that freezes, and a thaw that freezes again. A guess from the forecast, since
// nothing here can see the ground ----
// Rule: at least 0.02 in of rain, or 3 hours of 35° or warmer with an inch of snow about, and then 32° or
// colder within 12 hours of the last wet hour.
// Rain that has had 5 dry, breezy hours above freezing first is taken to have dried up. Freezing rain counts
// by itself
const ICE_HOURS_AHEAD = 48;
