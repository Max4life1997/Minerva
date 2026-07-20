import React from 'react';import{createRoot}from'react-dom/client';import'./styles.css';import{App}from'./App';import{RichTextToolbar}from'./RichTextToolbar';import{ThemeToggle}from'./ThemeToggle';
createRoot(document.getElementById('root')!).render(<React.StrictMode><App/><RichTextToolbar/><ThemeToggle/></React.StrictMode>);
