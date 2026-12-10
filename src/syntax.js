const varCreates = [ // будет типо const abc = "def"
    "universal",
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
    "str",
    "str8",
    "str16",
    "str24",
    "str32",
    "str40",
    "str48",
    "str56",
    "str64",
    "bool",
    "list",
    "object",
    "file",
    "image",
    "sound",
    "base64",
    "char", // analog str8
]
//also sprite type but it uses other cmd
const importTitle = "#install"

const comments = [
    "// ", // js, c++
    "# ", // py
    ": ", // assember x86
]

const varsNames = /^[A-Za-z_][A-Za-z0-9_]*$/

const stringRegex = /"([^"]+)"/g
const charRegex = /'([^"]+)'/g
const numRegex = /^[0-9\.]+$/

export {
    varCreates,
    importTitle,
    comments,
    varsNames,
    stringRegex,
    charRegex,
    numRegex
}