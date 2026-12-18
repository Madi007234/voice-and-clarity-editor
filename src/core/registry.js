import {InputError,obj} from './input.js'
import {editor} from '../agents/editor.js'
const rows=[
 ['editor','Voice Editor','Research','Find stock phrases and dense sentences before a rewrite.','✎',editor]
]
export const agents=rows.map(([id,name,category,description,icon])=>({id,name,category,description,icon}))
export function run(id,input){
 if(id!==agents[0].id)throw new InputError('Unknown workflow.')
 return editor(obj(input))
}
