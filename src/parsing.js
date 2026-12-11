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
        if (code.startsWith(syntax.importTitle, i)) {
            tokens.push({ type: 'IMPORT', value: syntax.importTitle })
            i += syntax.importTitle.length
            continue
        }
        let skipped = false
        for (const c of syntax.comments) {
            if (code.slice(i, i + c.length) === c) {
                i += c.length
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
                while (j < len && syntax.numRegex.test(code[j])) {
                    j++
                }
                const full = code.slice(i, j)
                tokens.push({ type: full === type ? 'TYPE' : 'TYPE_WITH_NUMBER', value: full })
                i = j
                matched = true
                break
            }
        }
        if (matched) continue
        const sm = code.slice(i).match(syntax.stringRegex)
        if (sm) { tokens.push({ type: 'STRING', value: sm[1] }); i += sm[0].length; continue }
        const cm = code.slice(i).match(syntax.charRegex)
        if (cm) { tokens.push({ type: 'CHAR', value: cm[1] }); i += cm[0].length; continue }

        if (syntax.numRegex.test(code[i])) {
            let num = ''
            while (i < len && syntax.numRegex.test(code[i])) { num += code[i]; i++ }
            tokens.push({ type: 'NUMBER', value: num })
            continue
        }
        let j = i
        while (j < len && /[A-Za-z0-9_]/.test(code[j])) j++
        const word = code.slice(i, j)
        if (syntax.varsNames.test(word)) {
            tokens.push({ type: 'IDENTIFIER', value: word })
            i = j
            continue
        }

        if (code[i] === '=') {
            tokens.push({ type: 'SYMBOL', value: '=' })
            i++
            continue
        }

        throw new SyntaxError(`ValueError: unexpected ${code[i]} (position ${i})`)
    }
    return tokens
}

const parse = (code) => {
    const tokens = tokenize(code)
    const ast = []
    let i = 0

    while (i < tokens.length) {
        const t = tokens[i]

        if (t.type === 'TYPE' || t.type === 'TYPE_WITH_NUMBER') {
            const prefix = t.value
            i++
            if (i >= tokens.length || tokens[i].type !== 'IDENTIFIER') {
                throw new SyntaxError(`SynataxError: expected variable after "${prefix}"`)
            }
            const name = tokens[i].value
            if (!syntax.varsNames.test(name)) {
                throw new SyntaxError(`NameError: invalid variable name: "${name}"`)
            }
            i++
            if (i >= tokens.length || tokens[i].type !== 'SYMBOL' || tokens[i].value !== '=') {
                throw new SyntaxError(`SyntaxError: expected "=" instead of: ${tokens[i]?.type || 'EOF'}`)
            }
            i++
            if (i >= tokens.length) {
                throw new SyntaxError(`SyntaxError: nothing is provided after =`)
            }
            const valueToken = tokens[i]
            if (valueToken.type !== 'STRING' && valueToken.type !== 'NUMBER' && valueToken.type !== 'CHAR') {
                throw new SyntaxError(`Неподдерживаемое значение: ${valueToken.type}`)
            }
            i++

            ast.push({
                type: 'var-create',
                prefix: prefix,
                name: name,
                value: valueToken
            })
        } else if (t.type === 'IMPORT') {
            i++
            if (i >= tokens.length || tokens[i].type !== 'IDENTIFIER') {
                throw new SyntaxError(`SyntaxError: expected module name after "${syntax.importTitle}"`)
            }
            const module = tokens[i].value
            if (!syntax.varsNames.test(module)) {
                throw new SyntaxError(`NameError: invalid module name: "${module}"`)
            }
            i++
            if (i >= tokens.length || tokens[i].type !== 'IDENTIFIER' || tokens[i].value !== 'as') {
                throw new SyntaxError(`SyntaxError: expected "as" after "${module}"`)
            }
            i++
            if (i >= tokens.length || tokens[i].type !== 'IDENTIFIER') {
                throw new SyntaxError(`SyntaxError: expected alias after "as"`)
            }
            const alias = tokens[i].value
            if (!syntax.varsNames.test(alias)) {
                throw new SyntaxError(`NameError: invalid alias name: "${alias}"`)
            }
            i++
            ast.push({
                type: 'import',
                module: module,
                as: alias
            })
            continue
        } else {
            throw new SyntaxError(`TokenError: unexpected token: ${t.type}`)
        }
    }

    return ast
}

export default parse
