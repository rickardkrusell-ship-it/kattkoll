import { useEffect, useRef, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { db, guests, row, storage, type Row } from "../books";

export function useBooks(user: User | null | undefined, active: boolean) {
  const [rows, setRows] = useState<Row[]>([]),
    [selected, choose] = useState(""),
    [ready, setReady] = useState(false);
  const [error, warn] = useState(""),
    [saving, lock] = useState(false);
  // Ignore a refresh that started before the latest write or a newer refresh.
  const epoch = useRef(0),
    writing = useRef(false);
  const selectedRow = rows.find((r) => r.id === selected) ?? rows[0];
  useEffect(() => {
    if (!active || user === undefined) return;
    let alive = true;
    async function refresh() {
      if (writing.current || document.hidden) return;
      const token = ++epoch.current;
      try {
        let list: Row[];
        if (user) {
          if (!db) throw Error();
          const { data, error } = await db
            .from("cat_books")
            .select("*")
            .order("id");
          if (error) throw error;
          list = data.flatMap((item) => {
            const parsed = row.safeParse(item);
            if (parsed.success) return [parsed.data];
            if (item.owner_id === user.id) throw Error();
            return [];
          });
        } else list = guests();
        if (!alive || epoch.current !== token) return;
        setRows(list);
        setReady(true);
        choose((id) =>
          list.some((r) => r.id === id) ? id : (list[0]?.id ?? ""),
        );
      } catch {
        if (alive)
          warn(
            "Kunde inte läsa profilerna. Kontrollera anslutningen och lagringen och ladda om sidan.",
          );
      }
    }
    refresh();
    const timer = user ? setInterval(refresh, 45000) : undefined;
    document.addEventListener("visibilitychange", refresh);
    window.addEventListener("storage", refresh);
    return () => {
      alive = false;
      clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
      window.removeEventListener("storage", refresh);
    };
  }, [user, active]);
  async function write(next: Row[], insert = false) {
    if (writing.current || !next.length || user === undefined) return false;
    if (!insert && next[0].owner_id !== (user?.id ?? "")) return false;
    writing.current = true;
    epoch.current++;
    lock(true);
    warn("");
    try {
      const records = next.map((item) =>
        row.parse({
          ...item,
          owner_id: user?.id ?? "",
          version: insert ? 1 : item.version + 1,
        }),
      );
      const record = records[0];
      const merge = (previous: Row[]) =>
        insert
          ? [...previous, ...records]
          : previous.map((r) => (r.id === record.id ? record : r));
      if (user) {
        if (!db) throw Error();
        const table = db.from("cat_books");
        const query = insert
          ? table.insert(records)
          : table
              .update({ data: record.data, version: record.version })
              .eq("id", record.id)
              .eq("version", record.version - 1)
              .eq("owner_id", user.id);
        const { error, data } = await query.select("id");
        if (error || data.length !== records.length) throw Error();
      } else {
        if (JSON.stringify(guests()) !== JSON.stringify(rows)) throw Error();
        localStorage.setItem(storage, JSON.stringify(merge(rows)));
      }
      setRows(merge);
      if (insert) choose(record.id);
      return true;
    } catch {
      warn(
        "Kunde inte spara. Kontrollera ledigt utrymme och anslutning. Om profilen har ändrats på en annan enhet behöver du ladda om.",
      );
      return false;
    } finally {
      writing.current = false;
      lock(false);
    }
  }
  return { rows, selectedRow, choose, ready, error, warn, saving, write };
}
