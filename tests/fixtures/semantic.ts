export const cases = {
  A: {
    "math.ts":
      "export const price=2;\nexport function total(){return price}\nexport const sum=()=>total()",
    "main.ts": "import {sum} from './math'; sum()",
  },
  B: {
    "base.json": '{"compilerOptions":{"baseUrl":".","paths":{"@/*":["src/*"]}}}',
    "tsconfig.json": '{// inherited\n"extends":"./base"}',
    "src/domain/portfolio.ts":
      "// P\nexport function calculatePortfolioValue(){\n if(false)return 0\n return 1\n}",
    "src/lib/index.ts": "export {calculatePortfolioValue as calc} from '../domain/portfolio'",
    "service.ts":
      "import {calc as valueOf} from '@/lib'\n\n\n\nexport function getSummary(){\n\nreturn valueOf()\n}",
  },
  C: {
    "scope.ts":
      "function f(){} function g(){function f(){} f()} class A{run(){}} class B{run(){}} new A().run(); [1].map(()=>f()); unknown.run()",
  },
  D: {
    "child.tsx": "export const Child=()=> <i/>",
    "view.tsx":
      "import React,{useState} from 'react'; import {Child} from './child'; function useCount(){return useState(1)} export const View=React.memo(()=> <Child/>); function Other(){return 2}",
  },
  E: {
    "server.ts":
      "import express from 'express';import r from './routes';const app=express();const api=express.Router();app.use('/api',api);api.use('/auth',r)",
    "routes.ts":
      "import {Router} from 'express';const r=Router();function check(){} function login(){} r.post('/login',check,login); export default r",
  },
  F: {
    "src/app/api/items/[id]/route.ts": "export async function GET(){}",
    "pages/api/list.ts": "export default function list(){}",
    "app/page.tsx": "export default function Home(){return <main/>}",
  },
  G: {
    "db.ts":
      "function work(){prisma.user.findMany();prisma.order.create({});prisma.order.aggregate({})}",
  },
  H: {
    "bad.ts": "const broken = ;",
    "empty.js": "",
    "a.ts": "export * from './b'",
    "b.ts": "export * from './a'",
    "missing.ts": "import './absent';import 'library'; import(path); missing()",
  },
  I: {
    "helper.cjs": "function run(){} module.exports=run",
    "main.js": "const run=require('./helper.cjs');run()",
    "lib.cts": "export const n=1",
  },
  J: {
    "x.mts": "// 🍋\r\nexport function multiline(\r\n x:string\r\n){return (()=>x)()}\r\n",
    "y.jsx": "const x='🍋';\nconst y=<b/>",
  },
};
// Manual labels. Each list covers all predictions of this category in the named case.
export const labels = {
  imports: ["service.ts>src/lib/index.ts", "src/lib/index.ts>src/domain/portfolio.ts"],
  symbols: ["math.ts:price", "math.ts:total", "math.ts:sum"],
  calls: ["math.ts:3>math.ts:total", "main.ts:1>math.ts:sum"],
  routes: ["POST /api/auth/login", "GET /api/items/[id]", "ANY /api/list"],
  react: ["child.tsx:Child", "view.tsx:View"],
};
