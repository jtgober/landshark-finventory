/** Layout for the shareable top 5 image. Satori only supports flexbox, so every box is display:flex. */
export const CARD_WIDTH = 1080;
export const CARD_HEIGHT = 1350;
export const CARD_FONT = "Liberation Sans";

export interface CardRow {
  rank: number;
  name: string;
  /** "31.2 mi" or "4,101 ft". */
  value: string;
  /** A data: URL for the member's photo, or null to show initials. */
  avatar: string | null;
  initials: string;
}

// Gold, silver and bronze for the podium (as on trophies); club blue below it.
const RANK_COLORS = ["#d97706", "#6b7280", "#b45309", "#1E47A3", "#1E47A3"];

/**
 * A name safe to draw on the card. The renderer fetches emoji and other scripts from the internet
 * when the bundled font lacks them, and a failed fetch breaks the whole image, so keep only Latin,
 * Greek and Cyrillic letters, digits and common name punctuation.
 */
export function cardSafeName(name: string): string {
  const kept = name
    .normalize("NFC")
    .replace(/[^\p{Script=Latin}\p{Script=Greek}\p{Script=Cyrillic}\p{N}\s.'\u2019,-]/gu, "")
    .replace(/\s+/g, " ")
    .trim();
  return kept || "Club Member";
}

export function initialsOf(name: string): string {
  const parts = name.replace(/\./g, "").trim().split(/\s+/).filter(Boolean);
  const letters = parts.length > 1 ? parts[0][0] + parts[1][0] : (parts[0] ?? "?").slice(0, 2);
  return letters.toUpperCase() || "?";
}

export function Top5Card({
  title,
  subtitle,
  rows,
  logo,
  siteHost,
}: {
  title: string;
  subtitle: string;
  rows: CardRow[];
  logo: string | null;
  siteHost: string;
}) {
  return (
    <div
      style={{
        width: CARD_WIDTH,
        height: CARD_HEIGHT,
        display: "flex",
        flexDirection: "column",
        backgroundColor: "#EEF2FB",
        fontFamily: CARD_FONT,
        fontWeight: 700,
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          backgroundColor: "#183A88",
          padding: "40px 48px",
          height: 270,
        }}
      >
        {logo ? (
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              width: 190,
              height: 190,
              borderRadius: 32,
              backgroundColor: "#ffffff",
              marginRight: 40,
            }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text */}
            <img src={logo} width={170} height={170} />
          </div>
        ) : null}
        <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
          <div style={{ display: "flex", fontSize: 30, color: "#DCE4F6", letterSpacing: 3 }}>LOUISVILLE LANDSHARKS</div>
          <div style={{ display: "flex", fontSize: 76, color: "#ffffff", marginTop: 6 }}>{title}</div>
          <div style={{ display: "flex", fontSize: 40, color: "#DCE4F6", marginTop: 6 }}>{subtitle}</div>
        </div>
      </div>

      <div style={{ display: "flex", flexDirection: "column", padding: "36px 48px 0 48px", flex: 1 }}>
        {rows.map((row, i) => (
          <div
            key={row.rank}
            style={{
              display: "flex",
              alignItems: "center",
              height: 168,
              marginBottom: 18,
              padding: "0 36px",
              borderRadius: 30,
              backgroundColor: i === 0 ? "#fffbeb" : "#ffffff",
              border: i === 0 ? "4px solid #f59e0b" : "2px solid #B8C8EC",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                width: 84,
                height: 84,
                borderRadius: 42,
                backgroundColor: RANK_COLORS[i] ?? "#183A88",
                color: "#ffffff",
                fontSize: 46,
                marginRight: 28,
              }}
            >
              {row.rank}
            </div>
            {row.avatar ? (
              // eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text
              <img
                src={row.avatar}
                width={116}
                height={116}
                style={{ borderRadius: 58, objectFit: "cover", marginRight: 28 }}
              />
            ) : (
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  width: 116,
                  height: 116,
                  borderRadius: 58,
                  backgroundColor: "#DCE4F6",
                  color: "#183A88",
                  fontSize: 46,
                  marginRight: 28,
                }}
              >
                {row.initials}
              </div>
            )}
            <div
              style={{
                display: "flex",
                flex: 1,
                fontSize: 54,
                color: "#111827",
                whiteSpace: "nowrap",
                overflow: "hidden",
                textOverflow: "ellipsis",
              }}
            >
              {row.name}
            </div>
            <div style={{ display: "flex", fontSize: 58, color: "#183A88", marginLeft: 16 }}>{row.value}</div>
          </div>
        ))}
      </div>

      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "0 48px",
          height: 84,
          fontSize: 30,
          color: "#122C68",
        }}
      >
        <div style={{ display: "flex" }}>Multisport Club</div>
        <div style={{ display: "flex" }}>{siteHost}</div>
      </div>
    </div>
  );
}

export interface CombinedRow {
  rank: number;
  name: string;
  value: string;
  /** A data: URL for the member's photo, or null to show initials. */
  avatar: string | null;
  initials: string;
}

export interface CombinedSection {
  label: string;
  rows: CombinedRow[];
}

/** One tall card with the top 5 for every discipline. Rows are tighter than the single-discipline card. */
export function CombinedCard({
  title,
  subtitle,
  sections,
  logo,
  siteHost,
}: {
  title: string;
  subtitle: string;
  sections: CombinedSection[];
  logo: string | null;
  siteHost: string;
}) {
  return (
    <div
      style={{
        width: CARD_WIDTH,
        height: CARD_HEIGHT,
        display: "flex",
        flexDirection: "column",
        backgroundColor: "#EEF2FB",
        fontFamily: CARD_FONT,
        fontWeight: 700,
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          backgroundColor: "#183A88",
          padding: "0 40px",
          height: 176,
          flexShrink: 0,
        }}
      >
        {logo ? (
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              width: 124,
              height: 124,
              borderRadius: 24,
              backgroundColor: "#ffffff",
              marginRight: 28,
            }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text */}
            <img src={logo} width={110} height={110} />
          </div>
        ) : null}
        <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
          <div style={{ display: "flex", fontSize: 24, color: "#DCE4F6", letterSpacing: 3 }}>LOUISVILLE LANDSHARKS</div>
          <div style={{ display: "flex", fontSize: 56, color: "#ffffff" }}>{title}</div>
          <div style={{ display: "flex", fontSize: 30, color: "#DCE4F6" }}>{subtitle}</div>
        </div>
      </div>

      <div style={{ display: "flex", flexDirection: "column", padding: "16px 40px 0 40px", flex: 1 }}>
        {sections.map((section) => (
          <div key={section.label} style={{ display: "flex", flexDirection: "column", marginBottom: 10 }}>
            <div style={{ display: "flex", alignItems: "center", height: 38, marginBottom: 6, marginLeft: 4 }}>
              <div
                style={{
                  display: "flex",
                  width: 9,
                  height: 30,
                  borderRadius: 5,
                  backgroundColor: "#183A88",
                  marginRight: 12,
                }}
              />
              <div style={{ display: "flex", fontSize: 30, letterSpacing: 2, color: "#122C68" }}>{section.label}</div>
            </div>
            {section.rows.length === 0 ? (
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  height: 56,
                  padding: "0 18px",
                  borderRadius: 16,
                  backgroundColor: "#ffffff",
                  border: "2px solid #B8C8EC",
                  fontSize: 26,
                  color: "#9ca3af",
                }}
              >
                No activity yet
              </div>
            ) : (
              section.rows.map((row, i) => (
                <div
                  key={row.rank}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    height: 56,
                    marginBottom: 6,
                    padding: "0 18px",
                    borderRadius: 16,
                    backgroundColor: i === 0 ? "#fffbeb" : "#ffffff",
                    border: i === 0 ? "3px solid #f59e0b" : "2px solid #B8C8EC",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      width: 36,
                      height: 36,
                      borderRadius: 18,
                      backgroundColor: RANK_COLORS[i] ?? "#183A88",
                      color: "#ffffff",
                      fontSize: 22,
                      marginRight: 14,
                    }}
                  >
                    {row.rank}
                  </div>
                  {row.avatar ? (
                    // eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text
                    <img
                      src={row.avatar}
                      width={40}
                      height={40}
                      style={{ borderRadius: 20, objectFit: "cover", marginRight: 14 }}
                    />
                  ) : (
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        width: 40,
                        height: 40,
                        borderRadius: 20,
                        backgroundColor: "#DCE4F6",
                        color: "#183A88",
                        fontSize: 18,
                        marginRight: 14,
                      }}
                    >
                      {row.initials}
                    </div>
                  )}
                  <div
                    style={{
                      display: "flex",
                      flex: 1,
                      fontSize: 30,
                      color: "#111827",
                      whiteSpace: "nowrap",
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                    }}
                  >
                    {row.name}
                  </div>
                  <div style={{ display: "flex", fontSize: 30, color: "#183A88", marginLeft: 12 }}>{row.value}</div>
                </div>
              ))
            )}
          </div>
        ))}
      </div>

      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "0 40px",
          height: 52,
          flexShrink: 0,
          fontSize: 24,
          color: "#122C68",
        }}
      >
        <div style={{ display: "flex" }}>Multisport Club</div>
        <div style={{ display: "flex" }}>{siteHost}</div>
      </div>
    </div>
  );
}

export interface ClubCardData {
  title: string;
  subtitle: string;
  /** "48,213" */
  totalMiles: string;
  /** "That's 1.9 times around the Earth." */
  comparison: string;
  sports: { label: string; value: string }[];
  stats: { label: string; value: string; note?: string }[];
  /** One bar per month or day, each with a label under it ("" for none). */
  chart: { title: string; values: number[]; labels: string[] };
}

const CHART_HEIGHT = 300;

/** The whole club's week, month or year on one card: a headline distance, the three disciplines, other totals and a chart. */
export function ClubCard({
  data,
  logo,
  siteHost,
}: {
  data: ClubCardData;
  logo: string | null;
  siteHost: string;
}) {
  const peak = Math.max(...data.chart.values, 1);
  // A month of daily bars needs tighter gaps than a week or a year.
  const gap = data.chart.values.length > 12 ? 5 : 10;
  return (
    <div
      style={{
        width: CARD_WIDTH,
        height: CARD_HEIGHT,
        display: "flex",
        flexDirection: "column",
        backgroundColor: "#EEF2FB",
        fontFamily: CARD_FONT,
        fontWeight: 700,
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          backgroundColor: "#183A88",
          padding: "0 40px",
          height: 176,
          flexShrink: 0,
        }}
      >
        {logo ? (
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              width: 124,
              height: 124,
              borderRadius: 24,
              backgroundColor: "#ffffff",
              marginRight: 28,
            }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text */}
            <img src={logo} width={110} height={110} />
          </div>
        ) : null}
        <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
          <div style={{ display: "flex", fontSize: 24, color: "#DCE4F6", letterSpacing: 3 }}>LOUISVILLE LANDSHARKS</div>
          <div style={{ display: "flex", fontSize: 56, color: "#ffffff" }}>{data.title}</div>
          <div style={{ display: "flex", fontSize: 30, color: "#DCE4F6" }}>{data.subtitle}</div>
        </div>
      </div>

      <div style={{ display: "flex", flexDirection: "column", padding: "28px 40px 0 40px", flex: 1 }}>
        <div style={{ display: "flex", alignItems: "baseline" }}>
          <div
            style={{
              display: "flex",
              fontSize: data.totalMiles.length > 7 ? 118 : 150,
              lineHeight: 1,
              color: "#0D1F4A",
              letterSpacing: -4,
            }}
          >
            {data.totalMiles}
          </div>
          <div style={{ display: "flex", fontSize: 44, color: "#183A88", marginLeft: 20 }}>miles together</div>
        </div>
        <div style={{ display: "flex", fontSize: 32, color: "#1E47A3", marginTop: 8 }}>{data.comparison}</div>

        <div style={{ display: "flex", marginTop: 28 }}>
          {data.sports.map((s, i) => (
            <div
              key={s.label}
              style={{
                display: "flex",
                flexDirection: "column",
                flex: 1,
                padding: "18px 22px",
                marginLeft: i === 0 ? 0 : 16,
                borderRadius: 20,
                backgroundColor: "#183A88",
              }}
            >
              <div style={{ display: "flex", fontSize: 26, color: "#B8C8EC", letterSpacing: 2 }}>{s.label}</div>
              <div style={{ display: "flex", fontSize: 50, color: "#ffffff" }}>{s.value}</div>
            </div>
          ))}
        </div>

        <div style={{ display: "flex", flexWrap: "wrap", marginTop: 16, marginLeft: -8, marginRight: -8 }}>
          {data.stats.map((s) => (
            <div key={s.label} style={{ display: "flex", width: "33.333%", padding: 8 }}>
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  flex: 1,
                  height: 132,
                  padding: "14px 20px",
                  borderRadius: 18,
                  backgroundColor: "#ffffff",
                  border: "2px solid #B8C8EC",
                }}
              >
                <div style={{ display: "flex", fontSize: 22, color: "#64748b" }}>{s.label}</div>
                <div style={{ display: "flex", fontSize: 44, color: "#0D1F4A" }}>{s.value}</div>
                {s.note ? <div style={{ display: "flex", fontSize: 20, color: "#1E47A3" }}>{s.note}</div> : null}
              </div>
            </div>
          ))}
        </div>

        <div style={{ display: "flex", flexDirection: "column", marginTop: 22 }}>
          <div style={{ display: "flex", fontSize: 26, color: "#122C68", marginBottom: 12 }}>{data.chart.title}</div>
          <div style={{ display: "flex", alignItems: "flex-end", height: CHART_HEIGHT }}>
            {data.chart.values.map((m, i) => (
              <div
                key={i}
                style={{
                  display: "flex",
                  flex: 1,
                  marginLeft: i === 0 ? 0 : gap,
                  height: Math.max(4, Math.round((m / peak) * CHART_HEIGHT)),
                  borderRadius: 8,
                  backgroundColor: m === peak ? "#1E47A3" : "#93ABE0",
                }}
              />
            ))}
          </div>
          <div style={{ display: "flex", marginTop: 8 }}>
            {data.chart.labels.map((l, i) => (
              <div
                key={i}
                style={{
                  display: "flex",
                  flex: 1,
                  justifyContent: "center",
                  marginLeft: i === 0 ? 0 : gap,
                  fontSize: 22,
                  color: "#64748b",
                }}
              >
                {l}
              </div>
            ))}
          </div>
        </div>
      </div>

      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "0 40px",
          height: 52,
          flexShrink: 0,
          fontSize: 24,
          color: "#122C68",
        }}
      >
        <div style={{ display: "flex" }}>Multisport Club</div>
        <div style={{ display: "flex" }}>{siteHost}</div>
      </div>
    </div>
  );
}
