// 포트폴리오의 C# 발췌문에 쓰이는 토큰만 구분한다.
const tokens = /(?<comment>\/\/[^\n]*|\/\*[\s\S]*?\*\/)|(?<string>\$?@"(?:""|[^"])*"|@\$"(?:""|[^"])*"|\$?"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*')|(?<number>\b(?:0[xX][\da-fA-F_]+|0[bB][01_]+|\d[\d_]*(?:\.[\d_]+)?(?:[eE][+-]?[\d_]+)?)(?:[fFdDmM]|[uU][lL]?|[lL][uU]?)?\b)|(?<word>\b[A-Za-z_]\w*\b)/g;
const keywords = new Set('abstract as async await base bool byte char class const decimal default delegate double enum event explicit extern false float get implicit in int interface internal is long namespace new null object operator out override params partial private protected public readonly record ref sbyte sealed set short static string struct this true uint ulong unsafe ushort using var virtual void volatile where'.split(' '));
const flow = new Set('break case catch continue do else finally for foreach goto if lock return switch throw try while yield'.split(' '));

function highlight(code) {
  const source = code.textContent;
  const fragment = document.createDocumentFragment();
  let line;
  let offset = 0;

  function append(text, kind) {
    text.split('\n').forEach((part, index) => {
      if (!line || index) {
        if (line) fragment.append('\n');
        line = document.createElement('span');
        line.className = 'portfolio-code-line';
        fragment.append(line);
      }
      if (!part) return;
      if (!kind) {
        line.append(part);
        return;
      }
      const token = document.createElement('span');
      token.className = `portfolio-code-${kind}`;
      token.textContent = part;
      line.append(token);
    });
  }

  for (const match of source.matchAll(tokens)) {
    const [text] = match;
    const { comment, string, number, word } = match.groups;
    const end = match.index + text.length;
    const kind = comment ? 'comment' : string ? 'string' : number ? 'number'
      : flow.has(word) ? 'flow' : keywords.has(word) ? 'keyword'
      : /^\s*\(/.test(source.slice(end)) ? 'method' : /^[A-Z]/.test(word) ? 'type' : '';
    append(source.slice(offset, match.index));
    append(text, kind);
    offset = end;
  }
  append(source.slice(offset));
  code.replaceChildren(fragment);
}

export function enhancePortfolioCode(root) {
  for (const pre of root.querySelectorAll('.portfolio-case-disclosure > pre[aria-label="C# 코드"]')) {
    const code = pre.querySelector('code');
    if (!code) continue;
    highlight(code);
    const editor = document.createElement('div');
    editor.className = 'portfolio-code-editor';
    const header = document.createElement('div');
    header.className = 'portfolio-code-header';
    header.setAttribute('aria-hidden', 'true');
    const tab = document.createElement('span');
    tab.className = 'portfolio-code-tab';
    const icon = document.createElement('i');
    icon.className = 'bi bi-filetype-cs';
    tab.append(icon, 'C#');
    header.append(tab);
    pre.before(editor);
    editor.append(header, pre);
  }
}

enhancePortfolioCode(document);
