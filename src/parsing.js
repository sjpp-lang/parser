import * as syntax from "./syntax.js"

const isWordChar = (ch) => /[A-Za-z0-9_]/.test(ch)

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
        for (const f of syntax.funcCreatesSorted) {
            if (code.startsWith(f, i) && !isWordChar(code[i + f.length] || ' ')) {
                tokens.push({ type: 'FUNC', value: f })
                i += f.length
                matched = true
                break
            }
        }
        if (matched) continue
        for (const type of syntax.varCreatesSorted) {
            if (code.startsWith(type, i)) {
                const next = code[i + type.length] || ' '
                const isNum = syntax.numRegex.test(next)
                const isWord = isWordChar(next)
                if (isNum) {
                    let j = i + type.length
                    while (j < len && syntax.numRegex.test(code[j])) j++
                    tokens.push({ type: 'TYPE_WITH_NUMBER', value: code.slice(i, j) })
                    i = j
                } else if (isWord) {
                    // пусто
                } else {
                    tokens.push({ type: 'TYPE', value: type })
                    i += type.length
                }
                if (isNum || !isWord) {
                    matched = true
                    break
                }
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

        if ('=(){};,'.includes(code[i])) {
            tokens.push({ type: 'SYMBOL', value: code[i] })
            i++
            continue
        }
        throw new SyntaxError(`ValueError: unexpected ${code[i]} (position ${i})`)
    }
    return tokens
}

const expectName = (tokens, i, after) => {
    if (i >= tokens.length || tokens[i].type !== 'IDENTIFIER') {
        throw new SyntaxError(`SyntaxError: expected name after "${after}"`)
    }
    const name = tokens[i].value
    if (!syntax.varsNames.test(name)) {
        throw new SyntaxError(`NameError: invalid name: "${name}"`)
    }
    return name
}

const expectSymbol = (tokens, i, sym) => {
    if (i >= tokens.length || tokens[i].type !== 'SYMBOL' || tokens[i].value !== sym) {
        throw new SyntaxError(`SyntaxError: expected "${sym}" instead of: ${tokens[i]?.type || 'EOF'}`)
    }
}

const parseParams = (tokens, i, funcName) => {
    const params = []
    if (tokens[i] && tokens[i].type === 'SYMBOL' && tokens[i].value === ')') {
        return [params, i + 1]
    }
    while (true) {
        const p = expectName(tokens, i, `"${funcName}" (parameter)`)
        params.push(p)
        i++
        if (tokens[i] && tokens[i].type === 'SYMBOL' && tokens[i].value === ',') { i++; continue }
        expectSymbol(tokens, i, ')')
        return [params, i + 1]
    }
}

const findMatchingBrace = (tokens, start) => {
    let depth = 1
    let end = start + 1
    while (end < tokens.length && depth > 0) {
        if (tokens[end].type === 'SYMBOL') {
            if (tokens[end].value === '{') depth++
            else if (tokens[end].value === '}') depth--
        }
        end++
    }
    if (depth !== 0) {
        throw new SyntaxError(`SyntaxError: missing "}"`)
    }
    return end - 1
}

const parseTokens = (tokens) => {
    const ast = []
    let i = 0
    while (i < tokens.length) {
        const t = tokens[i]
        if (t.type === 'TYPE' || t.type === 'TYPE_WITH_NUMBER') {
            const prefix = t.value
            i++
            const name = expectName(tokens, i, prefix)
            i++
            expectSymbol(tokens, i, '=')
            i++
            if (i >= tokens.length) {
                throw new SyntaxError(`SyntaxError: nothing is provided after =`)
            }
            const valueToken = tokens[i]
            if (valueToken.type !== 'STRING' && valueToken.type !== 'NUMBER' && valueToken.type !== 'CHAR' && valueToken.type !== 'IDENTIFIER') {
                throw new SyntaxError(`SyntaxError: unsupported value type: ${valueToken.type}`)
            }
            i++
            ast.push({
                type: 'var-create',
                prefix: prefix,
                name: name,
                value: valueToken.type === 'IDENTIFIER'
                    ? { type: 'VARIABLE', value: valueToken.value }
                    : valueToken
            })
        } else if (t.type === 'IMPORT') {
            i++
            const module = expectName(tokens, i, syntax.importTitle)
            i++
            if (i >= tokens.length || tokens[i].type !== 'IDENTIFIER' || tokens[i].value !== 'as') {
                throw new SyntaxError(`SyntaxError: expected "as" after "${module}"`)
            }
            i++
            const alias = expectName(tokens, i, '"as"')
            i++
            ast.push({
                type: 'import',
                module: module,
                as: alias
            })
        } else if (t.type === 'FUNC') {
            const keyword = t.value
            i++
            const name = expectName(tokens, i, keyword)
            i++
            expectSymbol(tokens, i, '(')
            i++
            const [params, j] = parseParams(tokens, i, name)
            i = j
            expectSymbol(tokens, i, '{')
            const closeIdx = findMatchingBrace(tokens, i)
            const bodyTokens = tokens.slice(i + 1, closeIdx)
            i = closeIdx + 1
            ast.push({
                type: 'func-create',
                prefix: keyword,
                name: name,
                params: params,
                body: parseTokens(bodyTokens)
            })

        } else {
            throw new SyntaxError(`TokenError: unexpected token: ${t.type}`)
        }
    }

    return ast
}

const parse = (code) => parseTokens(tokenize(code))

export default parse