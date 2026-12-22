import { getSymbolSeries } from "./sample-market";

/** Sample posts for the Feed until real posting exists. */
export type FeedPost = {
  id: string;
  author: string;
  handle: string;
  time: string;
  /** Plain text; $TICKER tags are highlighted when shown. */
  text: string;
  club?: string;
  trade?: { action: "Bought" | "Sold"; symbol: string; shares: number };
  /** A shared news story (see sample-news). */
  newsId?: string;
  /** A shared story copied into the post (your own shares). */
  news?: import("./sample-news").NewsItem;
  /** A stock card attached to the post. */
  stock?: string;
  /** The author's take on the stock, when they picked one. */
  sentiment?: Sentiment;
  likes: number;
  reposts: number;
  comments: number;
  /** A few sample replies shown when comments are opened. */
  replies?: SampleReply[];
  /** The author's photo (real accounts). */
  photo?: string;
  /** Saved on the server (shared with everyone), not sample content. */
  server?: boolean;
};

/** Bullish, bearish or neutral on the post's stock. */
export type Sentiment = "bull" | "bear" | "neutral";

/** A sample comment, which can have replies of its own. */
export type SampleReply = {
  author: string;
  text: string;
  time: string;
  likes?: number;
  replies?: SampleReply[];
  /** Server comments keep their id (so they can be answered) and the author's @handle. */
  id?: string;
  handle?: string;
};

export const feed: FeedPost[] = [
  {
    "id": "1",
    "author": "Dani Okafor",
    "handle": "danio",
    "time": "6m",
    "text": "ok who else checks the app every 20 minutes knowing full well nothing has changed $SPY",
    "likes": 9,
    "reposts": 0,
    "comments": 2,
    "replies": [
      {
        "author": "big mike",
        "handle": "bigmike_",
        "text": "i feel attacked",
        "time": "4m",
        "likes": 3
      },
      {
        "author": "Walt Jensen",
        "handle": "waltj52",
        "text": "Once a week, Sunday, with coffee. You'll sleep better.",
        "time": "3m",
        "likes": 5,
        "replies": [
          {
            "author": "Dani Okafor",
            "handle": "danio",
            "text": "walt i am on number four today",
            "time": "1m",
            "likes": 2
          }
        ]
      }
    ]
  },
  {
    "id": "2",
    "author": "Hannah Weiss",
    "handle": "hweiss",
    "time": "24m",
    "text": "I like the cars. I just can't make the price of $TSLA work without assuming a lot goes right.\n\nWhat are the bulls here actually counting on? Real question, not trying to start something.",
    "sentiment": "bear",
    "likes": 6,
    "reposts": 1,
    "comments": 2,
    "replies": [
      {
        "author": "Ruben Alvarado",
        "handle": "rubenalv",
        "text": "Self-driving, mostly. If you don't believe in that part I don't think there's a case at this price.",
        "time": "19m",
        "likes": 4,
        "replies": [
          {
            "author": "Hannah Weiss",
            "handle": "hweiss",
            "text": "That's where I land too. I just don't know how you put a number on it.",
            "time": "15m",
            "likes": 1,
            "replies": [
              {
                "author": "Kofi Mensah",
                "handle": "kofim",
                "text": "you don't, you size it small",
                "time": "11m",
                "likes": 6
              }
            ]
          }
        ]
      },
      {
        "author": "big mike",
        "handle": "bigmike_",
        "text": "vibes",
        "time": "17m",
        "likes": 14
      }
    ]
  },
  {
    "id": "3",
    "author": "Priya Venkat",
    "handle": "priyav",
    "time": "52m",
    "text": "Bought my first thing today, one share of $VTI. Took me three weeks to pick the most boring option available.",
    "sentiment": "bull",
    "trade": {
      "action": "Bought",
      "symbol": "VTI",
      "shares": 1
    },
    "likes": 17,
    "reposts": 0,
    "comments": 2,
    "replies": [
      {
        "author": "Walt Jensen",
        "handle": "waltj52",
        "text": "Boring is good. Welcome.",
        "time": "47m",
        "likes": 6
      },
      {
        "author": "eli",
        "handle": "eli_b04",
        "text": "what made you go with that over $VOO?",
        "time": "40m",
        "replies": [
          {
            "author": "Priya Venkat",
            "handle": "priyav",
            "text": "VTI has the smaller companies in it too. Honestly they move almost the same, I just had to pick one and stop reading.",
            "time": "31m",
            "likes": 4
          }
        ]
      }
    ]
  },
  {
    "id": "4",
    "author": "big mike",
    "handle": "bigmike_",
    "time": "1h",
    "text": "$NKE. that's it that's the post",
    "sentiment": "bull",
    "likes": 4,
    "reposts": 0,
    "comments": 1,
    "replies": [
      {
        "author": "Hannah Weiss",
        "handle": "hweiss",
        "text": "Could you maybe add a second sentence",
        "time": "58m",
        "likes": 11,
        "replies": [
          {
            "author": "big mike",
            "handle": "bigmike_",
            "text": "i like the shoes",
            "time": "57m",
            "likes": 19
          }
        ]
      }
    ]
  },
  {
    "id": "5",
    "author": "Walt Jensen",
    "handle": "waltj52",
    "time": "3h",
    "text": "I've had $KO in one account or another since before some of you were born. It has never once been exciting. My wife says the same about me.",
    "likes": 38,
    "reposts": 5,
    "comments": 2,
    "replies": [
      {
        "author": "Carmen Ortiz",
        "handle": "carmen_o",
        "text": "WALT 😭",
        "time": "3h",
        "likes": 7
      },
      {
        "author": "Lou Ferrante",
        "handle": "louf",
        "text": "The dividend has outlasted three of my cars.",
        "time": "2h",
        "likes": 9
      }
    ]
  },
  {
    "id": "6",
    "author": "Tess Holloway",
    "handle": "tess_h",
    "time": "4h",
    "text": "Every time I decide $COST is too expensive I go in for paper towels, spend $240, and change my mind.",
    "sentiment": "bull",
    "likes": 22,
    "reposts": 3,
    "comments": 1,
    "replies": [
      {
        "author": "marcus t.",
        "handle": "mtrem",
        "text": "Great business and overpriced can both be true. I'd wait.",
        "time": "4h",
        "likes": 5,
        "replies": [
          {
            "author": "Tess Holloway",
            "handle": "tess_h",
            "text": "you've been waiting since I met you",
            "time": "3h",
            "likes": 12,
            "replies": [
              {
                "author": "marcus t.",
                "handle": "mtrem",
                "text": "correct",
                "time": "3h",
                "likes": 8
              }
            ]
          }
        ]
      }
    ]
  },
  {
    "id": "7",
    "author": "eli",
    "handle": "eli_b04",
    "time": "5h",
    "text": "dumb question but if i buy $AAPL right before the dividend do i just get free money",
    "likes": 8,
    "reposts": 0,
    "comments": 2,
    "replies": [
      {
        "author": "Carmen Ortiz",
        "handle": "carmen_o",
        "text": "Not dumb. The price usually drops by about the dividend on that day, so it mostly evens out.",
        "time": "5h",
        "likes": 10,
        "replies": [
          {
            "author": "eli",
            "handle": "eli_b04",
            "text": "so no free money",
            "time": "5h",
            "likes": 3,
            "replies": [
              {
                "author": "Carmen Ortiz",
                "handle": "carmen_o",
                "text": "so no free money",
                "time": "4h",
                "likes": 9
              }
            ]
          }
        ]
      },
      {
        "author": "Lou Ferrante",
        "handle": "louf",
        "text": "We have all asked it.",
        "time": "3h",
        "likes": 4
      }
    ]
  },
  {
    "id": "8",
    "author": "Kofi Mensah",
    "handle": "kofim",
    "time": "7h",
    "text": "Trying to write down why I'd own $AMD instead of just more $NVDA and all I've got is \"it's the other one.\" Somebody give me a better reason.",
    "sentiment": "neutral",
    "likes": 11,
    "reposts": 2,
    "comments": 2,
    "replies": [
      {
        "author": "Ruben Alvarado",
        "handle": "rubenalv",
        "text": "Big buyers don't love having one supplier. That's most of my case, and it's a slow one.",
        "time": "6h",
        "likes": 5
      },
      {
        "author": "Dani Okafor",
        "handle": "danio",
        "text": "\"it's the other one\" is how I ended up with my dentist",
        "time": "6h",
        "likes": 8
      }
    ]
  },
  {
    "id": "9",
    "author": "June Park",
    "handle": "junebug",
    "time": "9h",
    "text": "Took my niece to a movie and spent the whole time thinking about $DIS instead of watching it. I may need a hobby.",
    "likes": 12,
    "reposts": 0,
    "comments": 0
  },
  {
    "id": "10",
    "author": "Lou Ferrante",
    "handle": "louf",
    "time": "Yesterday",
    "text": "Sold my $F. Nothing wrong with it. I just couldn't explain to myself why I still had it.",
    "trade": {
      "action": "Sold",
      "symbol": "F",
      "shares": 20
    },
    "likes": 13,
    "reposts": 1,
    "comments": 2,
    "replies": [
      {
        "author": "Walt Jensen",
        "handle": "waltj52",
        "text": "Best reason to sell there is.",
        "time": "22h",
        "likes": 7
      },
      {
        "author": "big mike",
        "handle": "bigmike_",
        "text": "noooo lou",
        "time": "21h",
        "likes": 2
      }
    ]
  },
  {
    "id": "11",
    "author": "Sophie Tran",
    "handle": "sophtran",
    "time": "Yesterday",
    "text": "My brother is all $QQQ. I'm mostly $SCHD. Whoever is behind at the end of next year cooks Thanksgiving.",
    "likes": 19,
    "reposts": 2,
    "comments": 1,
    "replies": [
      {
        "author": "Tess Holloway",
        "handle": "tess_h",
        "text": "are you a good cook",
        "time": "23h",
        "likes": 3,
        "replies": [
          {
            "author": "Sophie Tran",
            "handle": "sophtran",
            "text": "That's the problem, he wins either way.",
            "time": "22h",
            "likes": 10
          }
        ]
      }
    ]
  },
  {
    "id": "12",
    "author": "Ruben Alvarado",
    "handle": "rubenalv",
    "time": "Yesterday",
    "text": "Spent the weekend on $NFLX again. My problem isn't the business. It's that I can't tell how many more price increases people will sit through before they start rotating in and out, because I do it, and so does everyone I know.\n\nHappy to be wrong here.",
    "sentiment": "bear",
    "likes": 15,
    "reposts": 3,
    "comments": 2,
    "replies": [
      {
        "author": "Sophie Tran",
        "handle": "sophtran",
        "text": "I cancelled twice this year and came back both times, for what it's worth.",
        "time": "20h",
        "likes": 6,
        "replies": [
          {
            "author": "Ruben Alvarado",
            "handle": "rubenalv",
            "text": "That might be the bull case, actually.",
            "time": "19h",
            "likes": 4
          }
        ]
      },
      {
        "author": "marcus t.",
        "handle": "mtrem",
        "text": "Same question here. No good answer.",
        "time": "18h",
        "likes": 1
      }
    ]
  },
  {
    "id": "13",
    "author": "Carmen Ortiz",
    "handle": "carmen_o",
    "time": "2d",
    "text": "New rule this month: I write two sentences before I buy anything. Already talked myself out of one. $JPM survived.",
    "sentiment": "bull",
    "likes": 16,
    "reposts": 4,
    "comments": 2,
    "replies": [
      {
        "author": "Hannah Weiss",
        "handle": "hweiss",
        "text": "Stealing this.",
        "time": "2d",
        "likes": 3
      },
      {
        "author": "eli",
        "handle": "eli_b04",
        "text": "what was the one that didn't make it",
        "time": "2d",
        "replies": [
          {
            "author": "Carmen Ortiz",
            "handle": "carmen_o",
            "text": "not telling you, you'll buy it",
            "time": "2d",
            "likes": 13
          }
        ]
      }
    ]
  },
  {
    "id": "14",
    "author": "marcus t.",
    "handle": "mtrem",
    "time": "2d",
    "text": "Holding more cash than usual. Not calling a top, I've been early every single time I tried. $SPY",
    "sentiment": "bear",
    "likes": 7,
    "reposts": 0,
    "comments": 1,
    "replies": [
      {
        "author": "Kofi Mensah",
        "handle": "kofim",
        "text": "early is a nice word for it",
        "time": "2d",
        "likes": 9,
        "replies": [
          {
            "author": "marcus t.",
            "handle": "mtrem",
            "text": "I'm aware",
            "time": "2d",
            "likes": 4
          }
        ]
      }
    ]
  },
  {
    "id": "15",
    "author": "Dani Okafor",
    "handle": "danio",
    "time": "3d",
    "text": "my entire $SBUX research process is how long the line is",
    "likes": 10,
    "reposts": 0,
    "comments": 1,
    "replies": [
      {
        "author": "Priya Venkat",
        "handle": "priyav",
        "text": "Which one? This matters.",
        "time": "3d",
        "likes": 2
      }
    ]
  },
  {
    "id": "16",
    "author": "Sophie Tran",
    "handle": "sophtran",
    "time": "4d",
    "text": "Added one $MSFT.",
    "sentiment": "bull",
    "trade": {
      "action": "Bought",
      "symbol": "MSFT",
      "shares": 1
    },
    "likes": 3,
    "reposts": 0,
    "comments": 0
  },
  {
    "id": "17",
    "author": "Walt Jensen",
    "handle": "waltj52",
    "time": "5d",
    "text": "For the new folks: you don't need an opinion on everything. Most of mine were wrong. $VTI",
    "likes": 41,
    "reposts": 8,
    "comments": 0
  },
  {
    "id": "18",
    "author": "Tess Holloway",
    "handle": "tess_h",
    "time": "6d",
    "text": "saw three $RIVN trucks in one parking lot today. is that a signal or do I just live in Colorado",
    "sentiment": "neutral",
    "likes": 14,
    "reposts": 1,
    "comments": 1,
    "replies": [
      {
        "author": "June Park",
        "handle": "junebug",
        "text": "Colorado.",
        "time": "6d",
        "likes": 15
      }
    ]
  }
];

/** Price at the end of today and a small line for a shared trade's stock. */
export function tradeQuote(symbol: string) {
  const d = getSymbolSeries(symbol, "1D");
  const last = d[d.length - 1].v;
  const pct = ((last - d[0].v) / d[0].v) * 100;
  return { price: last, pct, up: pct >= 0, spark: d.filter((_, i) => i % 2 === 0).map((p) => p.v) };
}
