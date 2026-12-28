import type { MDXComponents } from "mdx/types";
import Link from "next/link";

// Typografie für Blogbeiträge (kein Typography-Plugin nötig).
/**
 * Tabelle in Blogbeiträgen: `<BlogTable head={[…]} rows={[[…]]} />`.
 * Die erste Spalte ist die Zeilenüberschrift. (Markdown-Tabellen bräuchten remark-gfm.)
 */
function BlogTable({ head, rows }: { head: string[]; rows: string[][] }) {
  return (
    <div
      className="mt-6 overflow-x-auto rounded-2xl border bg-card"
      role="region"
      aria-label={head.join(", ")}
      tabIndex={0}
    >
      <table className="w-full text-left text-sm">
        <thead>
          <tr className="border-b">
            {head.map((cell) => (
              <th key={cell} scope="col" className="p-3 font-semibold">
                {cell}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map(([first, ...rest]) => (
            <tr key={first} className="border-b align-top last:border-0">
              <th scope="row" className="p-3 font-medium">
                {first}
              </th>
              {rest.map((cell, i) => (
                <td key={head[i + 1]} className="p-3">
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const components: MDXComponents = {
  BlogTable,
  h2: (props) => (
    <h2
      className="mt-10 font-display text-2xl font-semibold tracking-tight"
      {...props}
    />
  ),
  h3: (props) => (
    <h3 className="mt-8 font-display text-xl font-semibold" {...props} />
  ),
  p: (props) => <p className="mt-4 leading-relaxed" {...props} />,
  ul: (props) => (
    <ul className="mt-4 list-disc space-y-1 pl-6 leading-relaxed" {...props} />
  ),
  ol: (props) => (
    <ol
      className="mt-4 list-decimal space-y-1 pl-6 leading-relaxed"
      {...props}
    />
  ),
  blockquote: (props) => (
    <blockquote
      className="mt-4 border-l-4 border-primary/40 pl-4 text-muted-foreground italic"
      {...props}
    />
  ),
  a: ({ href = "", ...props }) =>
    href.startsWith("/") ? (
      <Link href={href} className="text-primary underline" {...props} />
    ) : (
      <a
        href={href}
        className="text-primary underline"
        rel="noopener noreferrer"
        {...props}
      />
    ),
  strong: (props) => <strong className="font-semibold" {...props} />,
};

export function useMDXComponents(): MDXComponents {
  return components;
}
