// Quiet C++ colouring: comments step back, keywords and literals shift tone. No library, no rainbow.
const TOKEN = /(\/\/[^\n]*|\/\*[\s\S]*?\*\/)|("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])')|(^[ \t]*#\w+)|\b(\d[\d'.]*(?:e\d+)?(?:[uUlL]*)?)\b|\b(auto|bool|break|case|char|class|const|constexpr|continue|do|double|else|false|for|if|inline|int|ll|long|namespace|new|nullptr|operator|private|public|return|size_t|static|string|struct|switch|template|this|true|typename|unsigned|using|vector|void|while)\b/gm;

export function Code({ code }: { code: string }) {
  const out: (string | JSX.Element)[] = [];
  let at = 0;
  for (const m of code.matchAll(TOKEN)) {
    const i = m.index!;
    if (i > at) out.push(code.slice(at, i));
    const kind = m[1] ? "c" : m[2] || m[4] ? "l" : "k";
    out.push(
      <span key={i} className={`tk-${kind}`}>
        {m[0]}
      </span>
    );
    at = i + m[0].length;
  }
  out.push(code.slice(at));
  return <code>{out}</code>;
}
