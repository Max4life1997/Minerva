import type {Page,Space} from './types';
const json=async<T>(url:string,init?:RequestInit):Promise<T>=>{const response=await fetch(url,init);if(!response.ok)throw new Error((await response.json().catch(()=>null))?.message||'Ошибка запроса');return response.status===204?undefined as T:response.json()};
export const api={
  spaces:()=>json<Space[]>('/api/spaces'), pages:(spaceId:number)=>json<Page[]>(`/api/spaces/${spaceId}/pages`), page:(id:number)=>json<Page>(`/api/pages/${id}`),
  updateSpace:(id:number,data:Pick<Space,'archived'>)=>json<Space>(`/api/spaces/${id}`,{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)}),
  search:(q:string)=>json<Page[]>(`/api/search?q=${encodeURIComponent(q)}`),
  create:(spaceId:number,data:Partial<Page>)=>json<Page>(`/api/spaces/${spaceId}/pages`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)}),
  update:(id:number,data:Partial<Page>)=>json<Page>(`/api/pages/${id}`,{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)})
};
