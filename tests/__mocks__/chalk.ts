/**
 * Mock for chalk to avoid ES module issues in Jest
 */

const createChalk = (fn: (str: string) => string) => {
  const chalkFn = (str: string) => fn(str);
  chalkFn.bold = (str: string) => fn(str);
  return chalkFn;
};

const chalk = {
  red: createChalk((str) => str),
  green: createChalk((str) => str),
  yellow: createChalk((str) => str),
  blue: createChalk((str) => str),
  cyan: createChalk((str) => str),
  gray: createChalk((str) => str),
  dim: createChalk((str) => str),
  bold: (str: string) => str,
};

export default chalk;
