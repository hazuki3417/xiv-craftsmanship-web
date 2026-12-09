import { readdirSync, readFileSync } from "node:fs"
import { join } from "node:path"
import ts from "typescript"
import { describe, expect, it } from "vitest"

function stories(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name)
    return entry.isDirectory()
      ? stories(path)
      : /\.stories\.tsx?$/.test(entry.name)
        ? [path]
        : []
  })
}

describe("Storybook test contracts", () => {
  it("keeps visual and interaction stories disjoint", () => {
    const errors: string[] = []
    const files = stories(join(process.cwd(), "src"))
    expect(files.length).toBeGreaterThan(0)
    for (const path of files) {
      const source = ts.createSourceFile(
        path,
        readFileSync(path, "utf8"),
        ts.ScriptTarget.Latest,
        true,
      )
      for (const statement of source.statements) {
        if (
          !ts.isVariableStatement(statement) ||
          !statement.modifiers?.some(
            (m) => m.kind === ts.SyntaxKind.ExportKeyword,
          )
        )
          continue
        for (const declaration of statement.declarationList.declarations) {
          const value = declaration.initializer
          if (!value || !ts.isObjectLiteralExpression(value)) continue
          const props = value.properties.filter(ts.isPropertyAssignment)
          const tags = props.find(
            (p) => p.name.getText(source) === "tags",
          )?.initializer
          const names =
            tags && ts.isArrayLiteralExpression(tags)
              ? tags.elements.filter(ts.isStringLiteral).map((tag) => tag.text)
              : []
          const play = props.some((p) => p.name.getText(source) === "play")
          const visual = names.includes("vrt")
          const interaction = names.includes("interaction")
          if (
            visual === interaction ||
            (visual && (play || !names.includes("visual"))) ||
            (interaction && !play)
          ) {
            errors.push(path + ": " + declaration.name.getText(source))
          }
        }
      }
    }
    expect(errors).toEqual([])
  })
})
