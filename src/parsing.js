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
        if (syntax.varsNames.test(code[i])) {
            let name = ''
            while (syntax.varsNames.test(code[i])) {
                name += code[i]
                i++
            }
            tokens.push({ type: 'VARIABLE', value: name })
            continue
        }
        for (const type of syntax.varCreates) {
            if (code.slice(i, i + type.length) === type) {
                tokens.push({ type: 'TYPE', value: type })
                i += type.length
                break
            }
        }
        if (code[i] === ' ') {
            i++
            continue
        }
        throw new SyntaxError(`Unexpected character: ${code[i]}`)
    }
    
    return tokens
};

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
        } else {
            throw new SyntaxError(`Unknown token: ${token}`)
        }
    }
    
    return result
}

export default parse