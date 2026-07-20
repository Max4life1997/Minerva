import {render,screen,waitFor} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {afterEach,describe,expect,it} from 'vitest';
import {ThemeToggle} from './ThemeToggle';
describe('ThemeToggle',()=>{afterEach(()=>{document.body.className='';document.body.innerHTML='';localStorage.clear()});it('переключает и сохраняет тёмную тему в настройках',async()=>{const settings=document.createElement('div');settings.className='settings-list';document.body.append(settings);render(<ThemeToggle/>);const checkbox=await screen.findByRole('checkbox',{name:'Тёмная тема'});expect(checkbox).not.toBeChecked();await userEvent.click(checkbox);await waitFor(()=>expect(document.body).toHaveClass('dark'));expect(localStorage.getItem('sfera-dark-theme')).toBe('true');expect(checkbox).toBeChecked()})});
