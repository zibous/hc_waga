#!/usr/bin/env python3

import sqlite3
import pandas as pd

DB_FILE = "./data/meter_history.db"

METER_NAMES = {
    1: "WASSER",
    2: "GAS",
    3: "WARMWASSER"
}


def analyze_meter(df, meter_id):
    meter_name = METER_NAMES.get(meter_id, f"METER {meter_id}")

    meter_df = df[df["meter_id"] == meter_id].copy()

    if meter_df.empty:
        print(f"\n=== {meter_name} ===")
        print("Keine Daten vorhanden")
        return

    meter_df = meter_df.sort_values("timestamp")

    first = meter_df.iloc[0]
    last = meter_df.iloc[-1]

    meter_df["date"] = pd.to_datetime(
        meter_df["timestamp"],
        unit="s"
    ).dt.date

    meter_df["month"] = pd.to_datetime(
        meter_df["timestamp"],
        unit="s"
    ).dt.strftime("%Y-%m")

    total_records = len(meter_df)
    total_days = meter_df["date"].nunique()
    total_months = meter_df["month"].nunique()

    avg_per_day = total_records / total_days if total_days else 0

    print("\n" + "=" * 70)
    print(f"{meter_name}")
    print("=" * 70)

    print(
        f"Erster Wert : "
        f"{pd.to_datetime(first['timestamp'], unit='s')} "
        f"| total={first['total']:.3f}"
    )

    print(
        f"Letzter Wert: "
        f"{pd.to_datetime(last['timestamp'], unit='s')} "
        f"| total={last['total']:.3f}"
    )

    print()
    print(f"Datensätze gesamt : {total_records:,}")
    print(f"Tage mit Daten    : {total_days:,}")
    print(f"Monate mit Daten  : {total_months:,}")
    print(f"Ø Datensätze/Tag  : {avg_per_day:.2f}")

    # Tagesstatistik
    daily_counts = meter_df.groupby("date").size()

    print()
    print("Tagesstatistik:")
    print(f"  Min: {daily_counts.min()} Datensätze")
    print(f"  Max: {daily_counts.max()} Datensätze")
    print(f"  Ø  : {daily_counts.mean():.2f} Datensätze")

    # Monatsstatistik
    monthly_counts = meter_df.groupby("month").size()

    print()
    print("Monatsstatistik:")
    print(f"  Min: {monthly_counts.min()} Datensätze")
    print(f"  Max: {monthly_counts.max()} Datensätze")
    print(f"  Ø  : {monthly_counts.mean():.2f} Datensätze")


def main():

    conn = sqlite3.connect(DB_FILE)

    df = pd.read_sql_query("""
        SELECT
            timestamp,
            meter_id,
            total,
            current,
            last
        FROM meter_logs
        ORDER BY timestamp
    """, conn)

    conn.close()

    if df.empty:
        print("Keine Daten in meter_logs gefunden.")
        return

    print("\n")
    print("=" * 70)
    print("GESAMTÜBERSICHT")
    print("=" * 70)

    print(
        f"Zeitraum: "
        f"{pd.to_datetime(df['timestamp'].min(), unit='s')} "
        f"-> "
        f"{pd.to_datetime(df['timestamp'].max(), unit='s')}"
    )

    print(f"Datensätze gesamt: {len(df):,}")

    for meter_id in sorted(df["meter_id"].unique()):
        analyze_meter(df, meter_id)


if __name__ == "__main__":
    main()