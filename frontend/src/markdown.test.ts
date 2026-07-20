import {describe,expect,it} from 'vitest';
import {markdownToHtml} from './markdown';

describe('markdownToHtml',()=>{
 it('преобразует основные конструкции Markdown',()=>{const html=markdownToHtml('# Заголовок\n\nТекст с **жирным** и `кодом`\n\n- Один\n- Два\n\n> Цитата');expect(html).toContain('<h1>Заголовок</h1>');expect(html).toContain('<strong>жирным</strong>');expect(html).toContain('<code>кодом</code>');expect(html).toContain('<ul><li>Один</li><li>Два</li></ul>');expect(html).toContain('<blockquote>Цитата</blockquote>')});
 it('экранирует HTML и блокирует опасные ссылки',()=>{const html=markdownToHtml('<script>alert(1)</script>\n[опасно](javascript:alert(1))');expect(html).toContain('&lt;script&gt;');expect(html).not.toContain('<script>');expect(html).toContain('href="#"')});
});
