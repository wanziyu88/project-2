import 'fake-indexeddb/auto'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { downloadFile, saveFile } from './fileService'
afterEach(()=>{vi.restoreAllMocks();vi.unstubAllGlobals()})
describe('本地文件成果存储',()=>{
 it('真正保存文件内容并可以重新读取下载',async()=>{
   const file=new File(['GridTogether file content'],'result.txt',{type:'text/plain'})
   const id=crypto.randomUUID();await saveFile(file,id)
   const link={href:'',download:'',click:vi.fn()}
   vi.stubGlobal('document',{createElement:()=>link})
   let downloaded:Blob|undefined
   vi.spyOn(URL,'createObjectURL').mockImplementation(blob=>{downloaded=blob as Blob;return 'blob:test'})
   vi.spyOn(URL,'revokeObjectURL').mockImplementation(()=>{})
   await downloadFile(id,'result.txt')
   expect(await downloaded!.text()).toBe('GridTogether file content')
   expect(link.download).toBe('result.txt');expect(link.click).toHaveBeenCalledOnce()
 })
 it('找不到文件时清楚报错',async()=>{await expect(downloadFile('missing','result.txt')).rejects.toThrow('no longer stored in this browser')})
 it('超过 20 MB 的文件不写入数据库',async()=>{const file=new File([new Uint8Array(20*1024*1024+1)],'large.bin');await expect(saveFile(file,'large')).rejects.toThrow('20 MB')})
})
