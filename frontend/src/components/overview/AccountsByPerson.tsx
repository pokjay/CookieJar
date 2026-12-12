"use client";

import { useEffect, useState } from "react";
import { Sparkline, StatTile } from "@/components/ledger/ui";
import InteractiveChart from "@/components/ledger/InteractiveChart";
import AxisTicks from "@/components/ledger/AxisTicks";
import { paddedExtent } from "@/components/ledger/paths";
import {
  changeLabel,
  nisDelta,
  monthLabelShort,
  nis,
  nisShort,
  pct,
  signColor,
} from "@/components/ledger/format";
import { keyToYearMonth } from "@/components/spending/model";
import { groupByCategory, type AccountSeries, type AccountsData } from "./accounts";

const PERSON_COLORS = ["var(--fx-accent)", "var(--fx-s2)", "var(--fx-s3)", "var(--fx-s5)"];

/** One expandable line under a person — an account type, or a single account. */
interface Row {
  key: string;
  title: string;
  subtitle: string;
  category: string;
  values: number[];
  balance: number;
}

function buildRows(
  person: string,
  accounts: AccountSeries[],
  groupBy: "type" | "account",
  monthCount: number
): Row[] {
  if (groupBy === "account") {
    return accounts.map((a) => ({
      key: `${person}::acct-${a.id}`,
      title: a.name,
      subtitle: `ILS · ${a.category}`,
      category: a.category,
      values: a.values,
      balance: a.balance,
    }));
  }
  return groupByCategory(accounts, monthCount).map((g) => ({
    key: `${person}::${g.category}`,
    title: g.category,
    subtitle: `${g.accountCount} account${g.accountCount === 1 ? "" : "s"} · ILS`,
    category: g.category,
    values: g.values,
    balance: g.balance,
  }));
}

export default function AccountsByPerson({
  data,
  start,
  rangeLabel,
  compact,
  groupBy,
}: {
  data: AccountsData;
  start: number;
  rangeLabel: string;
  compact: boolean;
  groupBy: "type" | "account";
}) {
  const [openPersons, setOpenPersons] = useState<Record<string, boolean>>(() =>
    data.persons.length ? { [data.persons[0]]: true } : {}
  );
  const [openRow, setOpenRow] = useState<string | null>(null);

  // Row keys are mode-specific, so a row left open in one mode would otherwise
  // stay "open" as a key that no longer matches anything after switching.
  useEffect(() => setOpenRow(null), [groupBy]);

  const netWorth = data.total[data.total.length - 1] ?? 0;
  const last = data.monthKeys.length - 1;
  const labels = data.monthKeys.slice(start).map((k) => {
    const { year, month } = keyToYearMonth(k);
    return monthLabelShort(year, month);
  });

  return (
    <div className="flex flex-col gap-[11px]">
      {data.persons.map((person, i) => {
        const accounts = data.accounts.filter((a) => a.person === person);
        const total = accounts.reduce((s, a) => s + a.balance, 0);
        const then = accounts.reduce((s, a) => s + (a.values[start] ?? 0), 0);
        const open = !!openPersons[person];
        const color = PERSON_COLORS[i % PERSON_COLORS.length];

        return (
          <div
            key={person}
            className="overflow-hidden rounded-fx border border-fx-card-border bg-fx-card-bg shadow-fx"
          >
            <button
              type="button"
              data-testid={`account-group-${person}`}
              aria-expanded={open}
              onClick={() => setOpenPersons((p) => ({ ...p, [person]: !p[person] }))}
              className="flex w-full items-center gap-[13px] px-[17px] py-4 text-left"
            >
              <span
                className="flex h-[34px] w-[34px] flex-none items-center justify-center rounded-[11px] bg-fx-surface-2 text-[13.5px] font-semibold"
                style={{ color }}
              >
                {person.charAt(0)}
              </span>
              <span className="min-w-0 flex-1 basis-[120px]">
                <span className="block text-[15px] font-semibold text-fx-ink">{person}</span>
                <span className="mt-1 block text-[11.5px] text-fx-ink-3">
                  {accounts.length} accounts · {Math.round((total / (netWorth || 1)) * 100)}% of
                  household
                </span>
              </span>
              <span className="flex-none text-right">
                <span
                  data-testid={`account-group-${person}-total`}
                  className="fx-num block text-xl text-fx-ink"
                >
                  {nis(total)}
                </span>
                <span
                  data-testid={`account-group-${person}-change`}
                  className="mt-1 block text-[11.5px]"
                  style={{ color: signColor(total - then) }}
                >
                  {changeLabel(total - then, then)} · {rangeLabel}
                </span>
              </span>
              <span className="w-4 flex-none text-center text-[11px] text-fx-ink-3">
                {open ? "▲" : "▼"}
              </span>
            </button>

            {open &&
              buildRows(person, accounts, groupBy, data.monthKeys.length).map((row) => {
                const window = row.values.slice(start);
                const monthChange = row.balance - (row.values[last - 1] ?? row.balance);
                const rangeChange = row.balance - (row.values[start] ?? 0);
                const expanded = openRow === row.key;
                const accentColor =
                  row.category === "Bank Account" || row.category === "Rainy Day Fund"
                    ? "var(--fx-accent)"
                    : "var(--fx-s2)";
                const startBalance = row.values[start] ?? 0;
                const [lo, hi] = paddedExtent(window, 0.1);

                return (
                  <div key={row.key} className="border-t border-fx-line-2">
                    <button
                      type="button"
                      data-testid={`account-row-${row.key}`}
                      aria-expanded={expanded}
                      onClick={() => setOpenRow(expanded ? null : row.key)}
                      className={`flex w-full items-center gap-3 py-[13px] pl-6 pr-[17px] text-left ${
                        expanded ? "bg-fx-surface-2" : "hover:bg-fx-surface-2"
                      }`}
                    >
                      <span
                        className="h-[7px] w-[7px] flex-none rounded-sm"
                        style={{ background: accentColor }}
                      />
                      <span className="min-w-0 flex-1 basis-[120px]">
                        <span className="block truncate text-[13.5px] font-medium text-fx-ink">
                          {row.title}
                        </span>
                        <span className="mt-[5px] block font-fx-mono text-[10.5px] leading-none text-fx-ink-3">
                          {row.subtitle}
                        </span>
                      </span>
                      {!compact && (
                        <span className="w-[76px] flex-none">
                          <Sparkline values={window} color={accentColor} height={26} />
                        </span>
                      )}
                      <span className="flex-none text-right">
                        <span
                          data-testid={`account-row-${row.key}-total`}
                          className="fx-num block text-base text-fx-ink"
                        >
                          {nis(row.balance)}
                        </span>
                        <span
                          data-testid={`account-row-${row.key}-change`}
                          className="mt-1 block whitespace-nowrap text-[11px]"
                          style={{ color: signColor(rangeChange) }}
                        >
                          {changeLabel(rangeChange, row.values[start] ?? 0)}
                        </span>
                      </span>
                      <span className="w-4 flex-none text-center text-[11px] text-fx-ink-3">
                        {expanded ? "▲" : "▼"}
                      </span>
                    </button>

                    {expanded && (
                      <div className="bg-fx-surface-2 pb-[18px] pl-6 pr-[17px] pt-0.5">
                        <div className="mb-3.5 flex flex-wrap gap-2.5">
                          <StatTile
                            label="Change · 1 month"
                            value={nisShort(monthChange)}
                            color={signColor(monthChange)}
                          />
                          <StatTile
                            label={`Change · ${rangeLabel}`}
                            value={nisShort(rangeChange)}
                            color={signColor(rangeChange)}
                            sub={`from ${nisShort(startBalance)} · ${labels[0] ?? ""}`}
                          />
                          <StatTile
                            label="Share of net worth"
                            value={pct((row.balance / (netWorth || 1)) * 100).replace("+", "")}
                          />
                        </div>
                        <div data-testid={`account-row-${row.key}-chart`}>
                          <InteractiveChart
                            series={[
                              {
                                label: row.title,
                                values: window,
                                color: accentColor,
                                width: 2,
                                fill: true,
                              },
                            ]}
                            height={140}
                            min={lo}
                            max={hi}
                            pointCount={window.length}
                            markerColor={accentColor}
                            ariaLabel={`${row.title} balance history`}
                            tooltipTitle={(i) => labels[i]}
                            tooltipRows={(i) => {
                              // Compare against the month before, even when that
                              // month sits just outside the selected range.
                              const prev = row.values[start + i - 1];
                              return [
                                { label: "Balance", value: nis(window[i]), color: accentColor },
                                {
                                  label: "Change on month",
                                  value: prev === undefined ? "—" : nisDelta(window[i] - prev),
                                  color: "transparent",
                                },
                              ];
                            }}
                          />
                        </div>
                        <AxisTicks labels={labels} target={compact ? 4 : 6} className="mt-[7px]" />
                      </div>
                    )}
                  </div>
                );
              })}
          </div>
        );
      })}
    </div>
  );
}
