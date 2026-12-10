import * as syntax from "./syntax.js"

const tokenize = (code) => {
    const tokens = []
    let i = 0
    while (i < code.length) {
        if (syntax.comments.includes(code[i])) {
            while (code[i] !== '\n' && i < code.length) {
                i++
            }
            i++
            continue
        }
        for (const type of syntax.varCreates) {
            if (code.slice(i, i + type.length) === type) {
                if (syntax.numRegex.test(code[i + type.length])) {
                    const numValue = ''
                    while (syntax.numRegex.test(code[i + type.length + numValue.length])) {
                        numValue += code[i + type.length]
                        i += type.length + numValue.length
                    }
                    tokens.push({ type: 'TYPE_WITH_NUMBER', value: code.slice(i, i + type.length + numValue.length) })
                    break
                }
                tokens.push({ type: 'TYPE', value: type })
                i += type.length
                break
            }
        }
        const stringMatch = code.slice(i).match(syntax.stringRegex)
        if (stringMatch) {
            tokens.push({ type: 'STRING', value: stringMatch[1] })
            i += stringMatch[0].length
            continue
        }
        const charMatch = code.slice(i).match(syntax.charRegex)
        if (charMatch) {
            tokens.push({ type: 'CHAR', value: charMatch[1] })
            i += charMatch[0].length
            continue
        }
        if (syntax.numRegex.test(code[i])) {
            let numValue = ''
            while (syntax.numRegex.test(code[i])) {
                numValue += code[i]
                i++
            }
            tokens.push({ type: 'NUMBER', value: numValue })
            continue
        }
        throw new SyntaxError(`Unexpected character: ${code[i]}`)
    }
    return tokens
}

const parse = (code) => {
    const tokens = tokenize(code)
    let current = 0
    const result = []
    while (current < tokens.length) {
        const token = tokens[current]
        if (token.type === 'VARIABLE') {
            result.push({ type: 'VARIABLE', value: token.value })
            current++
        } else if (token.type === 'TYPE') {
            result.push({ type: 'TYPE', value: token.value })
            current++
        } else if (token.type === 'TYPE_WITH_NUMBER') {
            result.push({ type: 'TYPE_WITH_NUMBER', value: token.value })
            current++
        } else if (token.type === 'STRING') {
            result.push({ type: 'STRING', value: token.value })
            current++
        } else if (token.type === 'CHAR') {
            result.push({ type: 'CHAR', value: token.value })
            current++
        } else if (token.type === 'NUMBER') {
            result.push({ type: 'NUMBER', value: token.value })
            current++
        } else {
            throw new SyntaxError(`Unknown token: ${token}`)
        }
    }
    return result
}

export default parse