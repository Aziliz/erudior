import Markdown from "./Markdown";

/**
 * A question's explainDiagram (bare Mermaid source), drawn like a lesson's ```mermaid block:
 * themed, lazy-loaded, with its accTitle/accDescr as the fallback text. Show it only once the
 * question has been checked and its explanation is visible.
 */
export default function ExplainDiagram({ source, className = "" }: { source?: string; className?: string }) {
  const src = source?.trim();
  // A fence inside would end the block early (course checker rejects it too).
  if (!src || src.includes("```")) return null;
  return <Markdown source={"```mermaid\n" + src + "\n```"} className={`prose explain-diagram ${className}`.trim()} decorate={false} />;
}
