import * as syntax from "./syntax.js"

const tokenize = (code) => {
    const tokens = []
    let i = 0
    const len = code.length

    while (i < len) {
        if (code[i] === ' ' || code[i] === '\t' || code[i] === '\n') {
            i++
            continue
        }
        let skipped = false
        for (const comment of syntax.comments) {
            if (code.slice(i, i + comment.length) === comment) {
                i += comment.length
                while (i < len && code[i] !== '\n') i++
                if (i < len && code[i] === '\n') i++
                skipped = true
                break
            }
        }
        if (skipped) continue
        let matched = false
        for (const type of syntax.varCreatesSorted) {
            if (code.slice(i, i + type.length) === type) {
                let j = i + type.length
                let tail = ''
                while (j < len && syntax.numRegex.test(code[j])) {
                    tail += code[j]
                    j++
                }
                if (tail) {
                    tokens.push({ type: 'TYPE_WITH_NUMBER', value: type + tail })
                } else {
                    tokens.push({ type: 'TYPE', value: type })
                }
                i = j
                matched = true
                break
            }
        }
        if (matched) continue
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
            let num = ''
            while (i < len && syntax.numRegex.test(code[i])) {
                num += code[i]
                i++
            }
            tokens.push({ type: 'NUMBER', value: num })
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