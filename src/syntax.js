const varCreates = [ // будет типо const abc = "def"
    "universal",
    "uni",
    "const",
    "int",
    "int4",
    "int8",
    "int16",
    "int24",
    "int32",
    "int40",
    "int48",
    "int56",
    "int64",
    "num",
    "num4",
    "num8",
    "num16",
    "num24",
    "num32",
    "num40",
    "num48",
    "num56",
    "num64",
    "str8",
    "str16",
    "str24",
    "str32",
    "str40",
    "str48",
    "str56",
    "str64",
    "str",
    "bool",
    "list",
    "object",
    "file",
    "image",
    "sound",
    "base64",
    "char", // analog str8
    "array", //analog list
]
//also sprite type but it uses other cmd
const installTitle = "#install" // будет типо #install abc as a
const importTitle = "#import" // будет типо #import abc from "module" as a
const asTitle = "as"
const fromTitle = "from"

const comments = [
    "// ", // js, c++
    "# ", // py
]

const varsNames = /^[A-Za-z_][A-Za-z0-9_]*$/

const stringRegex = /^"((?:\\.|[^"\\])*)"/y
const charRegex = /^'((?:\\.|[^'\\])*)'/y
const numRegex = /^[0-9\.]+$/

const escapeMap = {
    "n": "\n",
    "t": "\t",
    "r": "\r",
    "0": "\0",
    "\\": "\\",
    '"': '"',
    "'": "'"
}

const unescapeString = (raw) => raw.replace(/\\(.)/g, (_, c) => escapeMap[c] !== undefined ? escapeMap[c] : c)

const varCreatesSorted = [...varCreates].sort((a, b) => b.length - a.length)
const funcCreates = [ // типо func name(args) {\ncode\n}
    "func",
    "def",
    "defunc"
]

const mathSyms = {
    plus: "+",
    minus: "-",
    times: "*",
    divide: "/",
    remainder: "%",
    power: "**",
    and: "&&",
    or: "||"
}

const funcCreatesSorted = [...funcCreates].sort((a, b) => b.length - a.length)

const returnKeywords = ["return"]

const returnKeywordsSorted = [...returnKeywords].sort((a, b) => b.length - a.length)

const ifKeywords = ["if"]
const elseKeywords = ["else"]

const ifKeywordsSorted = [...ifKeywords].sort((a, b) => b.length - a.length)
const elseKeywordsSorted = [...elseKeywords].sort((a, b) => b.length - a.length)


const eventKeywords = ["event"]
const sendKeywords = ["send"]

const eventKeywordsSorted = [...eventKeywords].sort((a, b) => b.length - a.length)
const sendKeywordsSorted = [...sendKeywords].sort((a, b) => b.length - a.length)

const forKeywords = ["for"]

const forKeywordsSorted = [...forKeywords].sort((a, b) => b.length - a.length)

const whileKeywords = ["while"]
const breakKeywords = ["break"]
const continueKeywords = ["continue"]

const whileKeywordsSorted = [...whileKeywords].sort((a, b) => b.length - a.length)
const breakKeywordsSorted = [...breakKeywords].sort((a, b) => b.length - a.length)
const continueKeywordsSorted = [...continueKeywords].sort((a, b) => b.length - a.length)


const notKeywords = ["not", "!"]
const notKeywordsSorted = [...notKeywords].sort((a, b) => b.length - a.length)

const repeatKeyword = "repeat"
const switchKeyword = "switch"
const caseKeyword = "case"

const compoundOps = ["+=", "-=", "*=", "/=", "%="]

const keywordTypes = {
    "try": "TRY",
    "catch": "CATCH",
    "throw": "THROW",
    "class": "CLASS",
    "new": "NEW",
    "this": "THIS",
    "as": "AS",
    "from": "FROM",
    "foreach": "FOREACH",
    "true": "TRUE",
    "false": "FALSE",
    "wait": "WAIT"
}

const keywordWordsSorted = Object.keys(keywordTypes).sort((a, b) => b.length - a.length)

export {
    varCreates,
    installTitle,
    importTitle,
    asTitle,
    fromTitle,
    comments,
    varsNames,
    stringRegex,
    charRegex,
    numRegex,
    unescapeString,
    varCreatesSorted,
    funcCreates,
    funcCreatesSorted,
    mathSyms,
    returnKeywords,
    returnKeywordsSorted,
    ifKeywordsSorted,
    elseKeywordsSorted,
    sendKeywordsSorted,
    eventKeywordsSorted,
    forKeywordsSorted,
    whileKeywordsSorted,
    breakKeywordsSorted,
    continueKeywordsSorted,
    notKeywords,
    repeatKeyword,
    switchKeyword,
    caseKeyword,
    compoundOps,
    keywordTypes,
    keywordWordsSorted
}