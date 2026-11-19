import { Fragment } from "react";

// Formato simple y seguro para los textos legales (no se interpreta HTML):
//   ## Título     ### Subtítulo     - elemento de lista     **negrita**     línea en blanco = nuevo párrafo
function inline(text: string): React.ReactNode[] {
  return text.split(/(\*\*[^*]+\*\*)/g).map((part, i) =>
    part.startsWith("**") && part.endsWith("**") && part.length > 4
      ? <strong key={i} className="font-bold text-ink">{part.slice(2, -2)}</strong>
      : <Fragment key={i}>{part}</Fragment>,
  );
}

export function LegalContent({ content }: { content: string }) {
  const blocks: React.ReactNode[] = [];
  const lines = content.replace(/\r/g, "").split("\n");
  let para: string[] = [];
  let list: string[] = [];

  const flushPara = () => {
    if (para.length) blocks.push(<p key={blocks.length} className="leading-relaxed">{inline(para.join(" "))}</p>);
    para = [];
  };
  const flushList = () => {
    if (list.length) {
      blocks.push(
        <ul key={blocks.length} className="list-disc space-y-1.5 pl-6 marker:text-brand">
          {list.map((li, i) => <li key={i} className="leading-relaxed">{inline(li)}</li>)}
        </ul>,
      );
    }
    list = [];
  };

  for (const raw of lines) {
    const line = raw.trim();
    if (!line) { flushPara(); flushList(); continue; }
    if (line.startsWith("### ")) { flushPara(); flushList(); blocks.push(<h3 key={blocks.length} className="display pt-2 text-lg font-bold text-ink">{inline(line.slice(4))}</h3>); continue; }
    if (line.startsWith("## ")) { flushPara(); flushList(); blocks.push(<h2 key={blocks.length} className="display pt-4 text-2xl font-extrabold text-ink">{inline(line.slice(3))}</h2>); continue; }
    if (line.startsWith("# ")) { flushPara(); flushList(); blocks.push(<h2 key={blocks.length} className="display pt-4 text-2xl font-extrabold text-ink">{inline(line.slice(2))}</h2>); continue; }
    if (line.startsWith("- ")) { flushPara(); list.push(line.slice(2)); continue; }
    flushList();
    para.push(line);
  }
  flushPara();
  flushList();

  return <div className="space-y-3 text-ink-2">{blocks}</div>;
}
