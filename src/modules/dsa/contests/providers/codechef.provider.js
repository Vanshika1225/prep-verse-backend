import axios from "axios";

const CODECHEF_API = "https://www.codechef.com/api/list/contests/all";

const parseOptionalNumber = (value) => {
  if (value === null || value === undefined || value === "") {
    return null;
  }

  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
};

export const fetchCodeChefContests = async () => {
  const response = await axios.get(CODECHEF_API, {
    timeout: 15000,
  });

  if (!response.data) {
    throw new Error("CodeChef API failed to provide data");
  }

  return response.data;
};

export const normaliseCodeChefContest = (contest) => {
  const startTime = new Date(contest.contest_start_date_iso);

  const endTime = new Date(contest.contest_end_date_iso);

  return {
    platform: "CodeChef",

    externalId: contest.contest_code,

    name: contest.contest_name,

    startTime,

    endTime,

    duration: (endTime.getTime() - startTime.getTime()) / 1000,

    url: `https://www.codechef.com/contests/${contest.contest_code}`,

    registrationUrl: `https://www.codechef.com/contests/${contest.contest_code}`,

    phase: "BEFORE",

    type: "CONTEST",

    lastSyncedAt: new Date(),
  };
};

export const fetchCodeChefUserContests = async (handle) => {
  const response = await axios.get(
    `https://www.codechef.com/users/${encodeURIComponent(handle)}`,
    {
      headers: {
        "User-Agent": "Mozilla/5.0",
        Accept: "text/html",
      },
      timeout: 15000,
    },
  );

  const html = response.data;

  if (typeof html !== "string") {
    throw new Error("Invalid CodeChef profile response");
  }

  const match = html.match(/\bvar\s+all_rating\s*=\s*(\[[\s\S]*?\])\s*;/);

  if (!match) {
    throw new Error(`CodeChef rating history not found for handle "${handle}"`);
  }

  let history;

  try {
    history = JSON.parse(match[1]);
  } catch {
    throw new Error("Invalid CodeChef rating history response");
  }

  if (!Array.isArray(history)) {
    throw new Error("Invalid CodeChef rating history response");
  }

  return history
    .map((contest, index) => {
      const ratingAfter = parseOptionalNumber(contest.rating);
      const ratingBefore =
        index > 0 ? parseOptionalNumber(history[index - 1].rating) : null;
      const rank = parseOptionalNumber(contest.rank);
      const year = Number(contest.getyear);
      const month = Number(contest.getmonth);
      const day = Number(contest.getday);
      const attendedAt =
        Number.isInteger(year) &&
        Number.isInteger(month) &&
        Number.isInteger(day) &&
        month >= 1 &&
        month <= 12 &&
        day >= 1 &&
        day <= 31
          ? new Date(Date.UTC(year, month - 1, day))
          : null;

      return {
        externalId: contest.code ? String(contest.code) : "",
        rank,
        ratingBefore,
        ratingAfter,
        ratingChange:
          ratingBefore !== null && ratingAfter !== null
            ? ratingAfter - ratingBefore
            : null,
        attendedAt,
      };
    })
    .filter((contest) => contest.externalId && contest.ratingAfter !== null);
};
