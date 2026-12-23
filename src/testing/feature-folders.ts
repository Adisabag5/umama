// The shape of a feature folder (code guide, practice 7). `files` are the
// paths inside the feature; tests may sit beside any file. Returns what is wrong.
export function featureFolderProblems(feature: string, files: readonly string[]): string[] {
  const problems: string[] = [];
  const source = files.filter((f) => !/\.test\.tsx?$/.test(f));
  const has = (file: string) => source.includes(file);

  const mainFiles = [`${feature}-page.tsx`, `${feature}-layout.tsx`];
  if (mainFiles.filter(has).length !== 1) {
    problems.push(`needs exactly one main file: ${mainFiles.join(" or ")}`);
  }

  const partFolders = new Set<string>();
  for (const file of source) {
    const [top = "", name = "", ...rest] = file.split("/");
    if (!file.includes("/")) {
      if (![...mainFiles, "actions.ts", "types.ts"].includes(file)) {
        problems.push(`${file}: only the main file, actions.ts and types.ts sit at the top`);
      }
    } else if (!["components", "forms", "hooks", "utils"].includes(top)) {
      problems.push(`${file}: unknown folder ${top}/`);
    } else if (rest.length > 1 || (rest.length === 1 && (top === "hooks" || top === "utils"))) {
      problems.push(`${file}: too many folders`);
    } else if (rest.length === 1) {
      partFolders.add(`${top}/${name}`);
    } else if (top === "forms") {
      problems.push(`${file}: a form has its own folder`);
    }
  }

  for (const folder of partFolders) {
    const [top, name] = folder.split("/");
    if (!has(`${folder}/${name}.tsx`)) problems.push(`${folder}/: has no ${name}.tsx`);
    if (top === "forms" && !has(`${folder}/use-${name}.ts`)) {
      problems.push(`${folder}/: has no use-${name}.ts`);
    }
  }
  return problems;
}
