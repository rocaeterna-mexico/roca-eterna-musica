import { serviceIssues } from "../../services/scheduleEditing";

export function ServiceIssues({review}) {
  const groups=serviceIssues(review);
  if (!groups.length) return null;
  return (
    <details className="my-3 rounded-xl bg-brass/10 p-3 text-sm text-ink dark:text-white">
      <summary className="cursor-pointer font-semibold">
        {groups.map(group=>group.label+" ("+group.items.length+")").join(" · ")}
      </summary>
      <ul className="mt-2 list-disc space-y-1 pl-5">
        {groups.flatMap(group=>group.items.map((item,i)=><li key={group.label+i}>{item}</li>))}
      </ul>
    </details>
  );
}
