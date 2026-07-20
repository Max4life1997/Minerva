const escapeHtml=(value:string)=>value.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const safeUrl=(url:string)=>/^(https?:\/\/|mailto:|\/|#)/i.test(url.trim())?escapeHtml(url.trim()):'#';
const inline=(value:string)=>escapeHtml(value)
 .replace(/`([^`]+)`/g,'<code>$1</code>')
 .replace(/\[([^\]]+)\]\(([^)]+)\)/g,(_all,label,url)=>`<a href="${safeUrl(url)}" target="_blank" rel="noopener noreferrer">${label}</a>`)
 .replace(/\*\*([^*]+)\*\*/g,'<strong>$1</strong>')
 .replace(/__([^_]+)__/g,'<strong>$1</strong>')
 .replace(/(^|[^*])\*([^*]+)\*/g,'$1<em>$2</em>')
 .replace(/~~([^~]+)~~/g,'<s>$1</s>');

export function markdownToHtml(markdown:string){
 const lines=markdown.replace(/\r\n?/g,'\n').split('\n');const html:string[]=[];let list:''|'ul'|'ol'='';let code=false;let codeLines:string[]=[];
 const closeList=()=>{if(list){html.push(`</${list}>`);list=''}};
 for(const raw of lines){
  if(raw.trim().startsWith('```')){closeList();if(code){html.push(`<pre><code>${escapeHtml(codeLines.join('\n'))}</code></pre>`);codeLines=[]}code=!code;continue}
  if(code){codeLines.push(raw);continue}
  const unordered=raw.match(/^\s*[-*+]\s+(.+)/);const ordered=raw.match(/^\s*\d+[.)]\s+(.+)/);
  if(unordered||ordered){const next=unordered?'ul':'ol';if(list!==next){closeList();list=next;html.push(`<${list}>`)}html.push(`<li>${inline((unordered||ordered)![1])}</li>`);continue}
  closeList();if(!raw.trim())continue;
  const heading=raw.match(/^(#{1,6})\s+(.+)/);if(heading){const level=heading[1].length;html.push(`<h${level}>${inline(heading[2])}</h${level}>`);continue}
  if(/^\s*([-*_])(?:\s*\1){2,}\s*$/.test(raw)){html.push('<hr>');continue}
  const quote=raw.match(/^>\s?(.*)/);if(quote){html.push(`<blockquote>${inline(quote[1])}</blockquote>`);continue}
  html.push(`<p>${inline(raw)}</p>`);
 }
 closeList();if(codeLines.length)html.push(`<pre><code>${escapeHtml(codeLines.join('\n'))}</code></pre>`);return html.join('');
}
