import { CSSProperties, useEffect, useMemo, useState } from "react";
import { GitHubContributionDay } from "../../data/datatypes";
import { ActionLink, Skeleton } from "../../design/components";
import useIsMobile from "../../lib/hooks/useIsMobile";

const CACHE_KEY = "github_contributions_cache";
const CACHE_TIME_KEY = "github_contributions_cache_time";
const CACHE_DURATION_MS = 60 * 60 * 1000; // 1 hour

function readCachedContributions(): GitHubContributionDay[] | null {
  try {
    const cachedData = localStorage.getItem(CACHE_KEY);
    const cachedTime = localStorage.getItem(CACHE_TIME_KEY);
    if (!cachedData || !cachedTime) return null;
    if (Date.now() - parseInt(cachedTime, 10) >= CACHE_DURATION_MS) return null;
    const parsed = JSON.parse(cachedData);
    return Array.isArray(parsed) ? (parsed as GitHubContributionDay[]) : null;
  } catch {
    return null;
  }
}

function formatDateString(date: Date): string {
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  const dd = String(date.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

function getLevelClass(level: string): string {
  switch (level) {
    case "FIRST_QUARTILE":
      return "bg-(--ds-raw-bg-surface-light)/30";
    case "SECOND_QUARTILE":
      return "bg-(--ds-raw-bg-surface-light)/52";
    case "THIRD_QUARTILE":
      return "bg-(--ds-raw-bg-surface-light)/75";
    case "FOURTH_QUARTILE":
      return "bg-(--ds-raw-bg-surface-light)";
    case "NONE":
    default:
      return "bg-(--ds-raw-bg-surface-light)/12";
  }
}

export interface GithubContributionTrackerProps {
  viewTransitionName?: string;
  className?: string;
}

/**
 * Compact GitHub contribution heatmap adapted for the v10 projects rail
 * with 1-hour localStorage caching and on-accent surface contrast.
 */
export function GithubContributionTracker({
  viewTransitionName,
  className = "",
}: GithubContributionTrackerProps) {
  const isMobile = useIsMobile();
  const transitionStyle: CSSProperties | undefined = viewTransitionName
    ? { viewTransitionName }
    : undefined;

  const [contributions, setContributions] = useState<GitHubContributionDay[]>(
    () => readCachedContributions() ?? []
  );
  const [loading, setLoading] = useState(() => readCachedContributions() === null);
  const [error, setError] = useState(false);

  useEffect(() => {
    if (readCachedContributions() !== null) return;

    let active = true;

    const fetchContributions = async () => {
      try {
        const apiUrl =
          import.meta.env.VITE_GITHUB_CONTRIBUTIONS_API_URL ||
          "https://github-contributions-api.kawarimidoll.deno.net/aamirhatim.json?flat=true";
        const response = await fetch(apiUrl);
        if (!response.ok) {
          throw new Error("Failed to fetch contributions");
        }
        const data = await response.json();

        if (!data || !Array.isArray(data.contributions)) {
          throw new Error("Invalid data format received");
        }

        const contributionsList = data.contributions as GitHubContributionDay[];
        try {
          localStorage.setItem(CACHE_KEY, JSON.stringify(contributionsList));
          localStorage.setItem(CACHE_TIME_KEY, Date.now().toString());
        } catch {
          // Ignore storage quota / privacy mode errors
        }

        if (active) {
          setContributions(contributionsList);
          setLoading(false);
        }
      } catch (err) {
        console.error("Error loading GitHub contributions:", err);
        if (active) {
          setError(true);
          setLoading(false);
        }
      }
    };

    fetchContributions();

    return () => {
      active = false;
    };
  }, []);

  const { weeks, monthLabels, hasData } = useMemo(() => {
    const today = new Date();
    const monthsToShow = isMobile ? 6 : 12;
    const startPeriodDate = new Date();
    startPeriodDate.setMonth(today.getMonth() - monthsToShow);
    startPeriodDate.setDate(startPeriodDate.getDate() - startPeriodDate.getDay());

    const startPeriodDateStr = formatDateString(startPeriodDate);
    const filtered = contributions.filter((c) => c.date >= startPeriodDateStr);

    const groupedWeeks: GitHubContributionDay[][] = [];
    let currentWeek: GitHubContributionDay[] = [];
    for (const day of filtered) {
      currentWeek.push(day);
      if (currentWeek.length === 7) {
        groupedWeeks.push(currentWeek);
        currentWeek = [];
      }
    }
    if (currentWeek.length > 0) {
      groupedWeeks.push(currentWeek);
    }

    const labels = groupedWeeks.map((week, idx) => {
      if (idx === 0 || idx >= groupedWeeks.length - 2) return "";
      const prevWeek = groupedWeeks[idx - 1];
      const currentMonth = new Date(`${week[0].date}T00:00:00`).toLocaleString(
        "default",
        { month: "short" }
      );
      const prevMonth = new Date(`${prevWeek[0].date}T00:00:00`).toLocaleString(
        "default",
        { month: "short" }
      );
      return currentMonth !== prevMonth ? currentMonth : "";
    });

    return {
      weeks: groupedWeeks,
      monthLabels: labels,
      hasData: filtered.length > 0,
    };
  }, [contributions, isMobile]);

  if (loading && !error) {
    return (
      <div
        aria-busy="true"
        style={transitionStyle}
        className={`w-full select-none flex flex-col gap-2.5 ${className}`}
      >
        <Skeleton surface="accent" variant="block" className="!h-[76px] w-full" />
        <Skeleton surface="accent" variant="text" className="!h-3.5 !w-36" />
      </div>
    );
  }

  if (error || (!loading && !hasData)) {
    return (
      <div
        style={transitionStyle}
        className={`w-full select-none flex flex-col gap-2.5 ${className}`}
      >
        <div className="flex items-center justify-center h-[72px] border border-(--ds-raw-bg-surface-light)/25 bg-(--ds-raw-bg-surface-light)/10 rounded-[var(--ds-radius-xs)] w-full px-3">
          <span className="ds-font-mono text-xs text-(--ds-raw-bg-surface-light)/80">
            GitHub contributions unavailable
          </span>
        </div>
        <ActionLink
          variant="cta"
          surface="accent"
          href="https://github.com/aamirhatim"
          external
        >
          See my work on GitHub
        </ActionLink>
      </div>
    );
  }

  return (
    <div
      data-testid="github-contribution-tracker"
      style={transitionStyle}
      className={`w-full select-none flex flex-col gap-2.5 ${className}`}
    >
      <div className="w-full overflow-hidden">
        {/* Month labels grid */}
        <div
          className="grid gap-[2px] ds-font-mono text-[10px] text-(--ds-raw-bg-surface-light)/75 mb-1 h-3.5 relative"
          style={{ gridTemplateColumns: `repeat(${weeks.length}, minmax(0, 1fr))` }}
        >
          {monthLabels.map((label, idx) => (
            <div key={idx} className="relative h-full">
              {label && (
                <span className="absolute top-0 left-0 font-medium whitespace-nowrap">
                  {label}
                </span>
              )}
            </div>
          ))}
        </div>

        {/* Day contribution grid */}
        <div
          className="grid gap-[2px]"
          style={{ gridTemplateColumns: `repeat(${weeks.length}, minmax(0, 1fr))` }}
        >
          {weeks.map((week, weekIdx) => (
            <div key={weekIdx} className="grid grid-rows-7 gap-[2px]">
              {week.map((day) => (
                <div
                  key={day.date}
                  title={`${day.date}: ${day.contributionCount} contribution${day.contributionCount === 1 ? "" : "s"}`}
                  className={`w-full aspect-square rounded-[1px] transition-colors duration-200 ${getLevelClass(day.contributionLevel)}`}
                />
              ))}
            </div>
          ))}
        </div>
      </div>

      <div className="flex items-center justify-between gap-2">
        <ActionLink
          variant="cta"
          surface="accent"
          href="https://github.com/aamirhatim"
          external
        >
          See my work on GitHub
        </ActionLink>
      </div>
    </div>
  );
}
