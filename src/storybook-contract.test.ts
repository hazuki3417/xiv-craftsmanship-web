import { readdirSync, readFileSync } from "node:fs"
import { join } from "node:path"
import { parseSync } from "oxc-parser"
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
      const source = readFileSync(path, "utf8")
      const parsed = parseSync(path, source)
      expect(parsed.errors, path).toEqual([])
      for (const statement of parsed.program.body) {
        if (
          statement.type !== "ExportNamedDeclaration" ||
          statement.declaration?.type !== "VariableDeclaration"
        )
          continue
        for (const declaration of statement.declaration.declarations) {
          const value = declaration.init
          if (value?.type !== "ObjectExpression") continue
          const props = value.properties.filter((p) => p.type === "Property")
          const propertyName = (p: (typeof props)[number]) =>
            !p.computed && p.key.type === "Identifier" ? p.key.name : undefined
          const tags = props.find((p) => propertyName(p) === "tags")?.value
          const names =
            tags?.type === "ArrayExpression"
              ? tags.elements.flatMap((tag) =>
                  tag?.type === "Literal" && typeof tag.value === "string"
                    ? [tag.value]
                    : [],
                )
              : []
          const play = props.some((p) => propertyName(p) === "play")
          const visual = names.includes("vrt")
          const interaction = names.includes("interaction")
          if (
            visual === interaction ||
            (visual && (play || !names.includes("visual"))) ||
            (interaction && !play)
          ) {
            errors.push(path + ": " + source.slice(declaration.id.start, declaration.id.end))
          }
        }
      }
    }
    expect(errors).toEqual([])
  })
})
