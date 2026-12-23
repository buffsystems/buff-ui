// #1235: a path from a Windows machine is read by its own separator.
import { describe, expect, it } from 'vitest'
import { pathName, pathParts, targetParts } from '../src/shared/chat/index.ts'

const NX = 'C:\\NX for Claude\\work\\server.py'

describe('paths of any machine', () => {
  it.each([
    [NX, 'server.py'],
    ['C:/work/shop/', 'shop'],
    ['\\\\server\\share\\shop', 'shop'],
    ['C:\\', 'C:'],
    ['work/shop', 'shop'],
    ['/home/user/a\\b', 'a\\b'],
    ['/', '/'],
  ])('%s is named %s', (path, name) => expect(pathName(path)).toBe(name))

  it('takes a path apart from the root down', () => {
    expect(pathParts('C:\\work\\shop')).toEqual(['C:', 'work', 'shop'])
    expect(pathParts('/work/shop')).toEqual(['work', 'shop'])
  })

  it('a step’s row cuts a Windows path before the file’s name, and never a command', () => {
    expect(targetParts(NX)).toEqual({ head: 'C:\\NX for Claude\\work\\', tail: 'server.py' })
    expect(targetParts('/w/a.ts')).toEqual({ head: '/w/', tail: 'a.ts' })
    expect(targetParts('/w/')).toEqual({ head: '/w/' })
    for (const command of [
      'C:\\t\\a.exe -r C:\\b\\c.txt',
      'C:\\t\\a.exe /quiet',
      'C:\\t\\a.exe > b',
    ])
      expect(targetParts(command)).toEqual({ head: command })
  })
})
