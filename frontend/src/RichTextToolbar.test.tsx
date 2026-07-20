import {render,screen,waitFor} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {afterEach,describe,expect,it,vi} from 'vitest';
import {RichTextToolbar} from './RichTextToolbar';

describe('RichTextToolbar',()=>{
 afterEach(()=>{document.body.innerHTML='';vi.restoreAllMocks()});
 it('применяет форматирование и уведомляет редактор об изменении',async()=>{
  const toolbar=document.createElement('div');toolbar.className='toolbar';const editor=document.createElement('div');editor.className='editor';editor.contentEditable='true';editor.innerHTML='<p>Текст</p>';document.body.append(toolbar,editor);
  const changed=vi.fn();editor.addEventListener('input',changed);const command=vi.fn().mockReturnValue(true);Object.defineProperty(document,'execCommand',{configurable:true,value:command});
  render(<RichTextToolbar/>);await waitFor(()=>expect(screen.getByRole('button',{name:'Жирный'})).toBeVisible());await userEvent.click(screen.getByRole('button',{name:'Жирный'}));
 expect(command).toHaveBeenCalledWith('bold',false,undefined);expect(changed).toHaveBeenCalledOnce();
 });
 it('вставляет преобразованный Markdown в редактор',async()=>{const toolbar=document.createElement('div');toolbar.className='toolbar';const editor=document.createElement('div');editor.className='editor';editor.contentEditable='true';document.body.append(toolbar,editor);const command=vi.fn().mockReturnValue(true);Object.defineProperty(document,'execCommand',{configurable:true,value:command});render(<RichTextToolbar/>);await userEvent.click(await screen.findByRole('button',{name:'Вставить Markdown'}));await userEvent.type(screen.getByRole('textbox',{name:'Markdown'}),'# Документ\n\n**важно**');await userEvent.click(screen.getByRole('button',{name:'Вставить в страницу'}));expect(command).toHaveBeenCalledWith('insertHTML',false,'<h1>Документ</h1><p><strong>важно</strong></p>')});
});
