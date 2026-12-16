export function getSpaceFromFilePath(item: {
  filePath: string;
  spaces: { space: string; filePath: string }[];
}): string {
  let { filePath, spaces } = item;

  let matchedSpace: string;

  let longestPrefix = 0;

  spaces.forEach(space => {
    let prefix: string = space.filePath.slice(
      0,
      space.filePath.lastIndexOf('/') + 1
    );

    if (prefix.length > longestPrefix && filePath.startsWith(prefix)) {
      longestPrefix = prefix.length;
      matchedSpace = space.space;
    }
  });

  return matchedSpace;
}
