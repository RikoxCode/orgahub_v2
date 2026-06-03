import { ROLE_LABELS, type AppRole } from "../../types/domain";
import { Badge } from "./Badge";

/** Zeigt die Vereinsrolle als farbcodierten Badge an. */
export function RoleBadge({ role }: { role: AppRole }) {
  const color =
    role === "dirigent"
      ? "indigo"
      : role === "muko"
        ? "green"
        : role === "vorstand"
          ? "amber"
          : "slate";
  return <Badge color={color}>{ROLE_LABELS[role]}</Badge>;
}
