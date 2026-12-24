import { card } from "@/components/ui/admin-classes";
import type { OrdersSummary } from "@/core/order-summary";

// What to cook for this Friday, most first.
export function CookingList({ dishes }: { dishes: OrdersSummary["toCook"] }) {
  return (
    <section className={card}>
      <h2 className="mb-2 font-medium">מה לבשל</h2>
      <ul className="grid grid-cols-1 gap-1 text-sm sm:grid-cols-2">
        {dishes.map((dish) => (
          <li
            key={dish.name}
            className="flex justify-between gap-3 border-b border-line py-1 last:border-0"
          >
            <span>{dish.name}</span>
            <span className="font-bold">× {dish.quantity}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
