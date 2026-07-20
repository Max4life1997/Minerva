export type Space={id:number;key:string;name:string;description:string;archived?:boolean};
export type Page={id:number;spaceId:number;parentId:number|null;title:string;content:string;folder?:boolean;author:string;updatedAt:string;version:number};
