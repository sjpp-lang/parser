import * as syntax from "./syntax.js"

let src = ""
let objStack = []

const isWordChar = (ch) => /[A-Za-z0-9_]/.test(ch)

const opPrec = {
    "||": -2,
    "&&": -1,
    "==": 0, "===": 0, "!=": 0, ">": 0, "<": 0, ">=": 0, "<=": 0,
    "+": 1, "-": 1,
    "*": 2, "/": 2, "%": 2,
    "**": 3
}
const rightAssoc = new Set(["**"])

const valueKeywords = { true: 'TRUE', false: 'FALSE' }
const valueKeywordsSorted = Object.keys(valueKeywords).sort((a, b) => b.length - a.length)

const showPos = (pos) => {
    if (!src) return ''
    let line = 1
    let lineStart = 0
    for (let k = 0; k < pos && k < src.length; k++) {
        if (src[k] === '\n') { line++; lineStart = k + 1 }
    }
    let lineEnd = src.indexOf('\n', lineStart)
    if (lineEnd === -1) lineEnd = src.length
    let text = src.slice(lineStart, lineEnd).trim()
    if (text.length > 60) text = text.slice(0, 60) + "..."
    return ` (line ${line}: "${text}")`
}

const literalHint = () => {
    if (objStack.length === 0 || !src) return ""
    return `, object literal opened here:${showPos(objStack[objStack.length - 1])}`
}

const tokenize = (code) => {
    src = code
    const tokens = []
    let i = 0
    const len = code.length

    while (i < len) {
        if (code[i] === ' ' || code[i] === '\t' || code[i] === '\n') {
            i++
            continue
        }
        if (code[i] === '#' && (i === 0 || code[i - 1] === '\n')) {
            while (i < len && code[i] !== '\n') i++
            continue
        }
        if (code[i] === '#' && /[A-Za-z_]/.test(code[i + 1] || ' ')) {
            let j = i + 1
            while (j < len && isWordChar(code[j])) j++
            tokens.push({ type: 'PRIVATE_NAME', value: code.slice(i + 1, j), pos: i })
            i = j
            continue
        }
        const tokStart = i
        if (code.startsWith(syntax.importTitle, i)) {
            tokens.push({ type: 'IMPORT', value: syntax.importTitle, pos: tokStart })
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
                tokens.push({ type: 'FUNC', value: f, pos: tokStart })
                i += f.length
                matched = true
                break
            }
        }
        if (matched) continue
        for (const r of syntax.returnKeywordsSorted) {
            if (code.startsWith(r, i) && !isWordChar(code[i + r.length] || ' ')) {
                tokens.push({ type: 'RETURN', value: r, pos: tokStart })
                i += r.length
                matched = true
                break
            }
        }
        if (matched) continue
        for (const k of syntax.ifKeywordsSorted) {
            if (code.startsWith(k, i) && !isWordChar(code[i + k.length] || ' ')) {
                tokens.push({ type: 'IF', value: k, pos: tokStart })
                i += k.length
                matched = true
                break
            }
        }
        if (matched) continue
        for (const k of syntax.elseKeywordsSorted) {
            if (code.startsWith(k, i) && !isWordChar(code[i + k.length] || ' ')) {
                tokens.push({ type: 'ELSE', value: k, pos: tokStart })
                i += k.length
                matched = true
                break
            }
        }
        if (matched) continue
        for (const k of syntax.whileKeywordsSorted) {
            if (code.startsWith(k, i) && !isWordChar(code[i + k.length] || ' ')) {
                tokens.push({ type: 'WHILE', value: k, pos: tokStart })
                i += k.length
                matched = true
                break
            }
        }
        if (matched) continue
        for (const k of syntax.forKeywordsSorted) {
            if (code.startsWith(k, i) && !isWordChar(code[i + k.length] || ' ')) {
                tokens.push({ type: 'FOR', value: k, pos: tokStart })
                i += k.length
                matched = true
                break
            }
        }
        if (matched) continue
        for (const k of syntax.breakKeywordsSorted) {
            if (code.startsWith(k, i) && !isWordChar(code[i + k.length] || ' ')) {
                tokens.push({ type: 'BREAK', value: k, pos: tokStart })
                i += k.length
                matched = true
                break
            }
        }
        if (matched) continue
        for (const k of syntax.continueKeywordsSorted) {
            if (code.startsWith(k, i) && !isWordChar(code[i + k.length] || ' ')) {
                tokens.push({ type: 'CONTINUE', value: k, pos: tokStart })
                i += k.length
                matched = true
                break
            }
        }
        if (matched) continue
        for (const k of syntax.notKeywords) {
            if (code.startsWith(k, i)) {
                if (k === '!') {
                    if (code.startsWith('!=', i)) continue
                    tokens.push({ type: 'NOT', value: k, pos: tokStart })
                    i += k.length
                    matched = true
                    break
                }
                if (!isWordChar(code[i + k.length] || ' ')) {
                    tokens.push({ type: 'NOT', value: k, pos: tokStart })
                    i += k.length
                    matched = true
                    break
                }
            }
        }
        if (matched) continue
        for (const k of syntax.eventKeywordsSorted) {
            if (code.startsWith(k, i) && !isWordChar(code[i + k.length] || ' ')) {
                tokens.push({ type: 'EVENT', value: k, pos: tokStart })
                i += k.length
                matched = true
                break
            }
        }
        if (matched) continue
        for (const k of syntax.sendKeywordsSorted) {
            if (code.startsWith(k, i) && !isWordChar(code[i + k.length] || ' ')) {
                tokens.push({ type: 'SEND', value: k, pos: tokStart })
                i += k.length
                matched = true
                break
            }
        }
        if (matched) continue
        for (const k of valueKeywordsSorted) {
            if (code.startsWith(k, i) && !isWordChar(code[i + k.length] || ' ')) {
                tokens.push({ type: valueKeywords[k], value: k, pos: tokStart })
                i += k.length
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
                    tokens.push({ type: 'TYPE_WITH_NUMBER', value: code.slice(i, j), pos: tokStart })
                    i = j
                } else if (isWord) {
                } else {
                    tokens.push({ type: 'TYPE', value: type, pos: tokStart })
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
        if (sm) { tokens.push({ type: 'STRING', value: syntax.unescapeString(sm[1]), pos: tokStart }); i += sm[0].length; continue }
        const cm = code.slice(i).match(syntax.charRegex)
        if (cm) {
            const ch = syntax.unescapeString(cm[1])
            if (ch.length !== 1) {
                throw new SyntaxError(`SyntaxError: char literal must contain exactly one character${showPos(tokStart)}`)
            }
            tokens.push({ type: 'CHAR', value: ch, pos: tokStart })
            i += cm[0].length
            continue
        }

        if (code[i] === '.' && /[A-Za-z_]/.test(code[i + 1] || ' ')) {
            tokens.push({ type: 'SYMBOL', value: '.', pos: tokStart })
            i++
            continue
        }
        if (syntax.numRegex.test(code[i])) {
            let num = ''
            while (i < len && syntax.numRegex.test(code[i])) { num += code[i]; i++ }
            tokens.push({ type: 'NUMBER', value: num, pos: tokStart })
            continue
        }
        let j = i
        while (j < len && /[A-Za-z0-9_]/.test(code[j])) j++
        const word = code.slice(i, j)
        if (word === 'try') {
            tokens.push({ type: 'TRY', value: word, pos: tokStart })
            i = j
            continue
        }
        if (word === 'catch') {
            tokens.push({ type: 'CATCH', value: word, pos: tokStart })
            i = j
            continue
        }
        if (word === 'class') {
            tokens.push({ type: 'CLASS', value: word, pos: tokStart })
            i = j
            continue
        }
        if (word === 'new') {
            tokens.push({ type: 'NEW', value: word, pos: tokStart })
            i = j
            continue
        }
        if (word === 'this') {
            tokens.push({ type: 'THIS', value: word, pos: tokStart })
            i = j
            continue
        }
        if (syntax.varsNames.test(word)) {
            if (code[j] === '(') {
                tokens.push({ type: 'FUNC_CALL', value: word, pos: tokStart })
                i = j + 1
            } else {
                tokens.push({ type: 'IDENTIFIER', value: word, pos: tokStart })
                i = j
            }
            continue
        }
        if (code.startsWith('&&', i)) { tokens.push({ type: 'SYMBOL', value: '&&', pos: tokStart }); i += 2; continue }
        if (code.startsWith('||', i)) { tokens.push({ type: 'SYMBOL', value: '||', pos: tokStart }); i += 2; continue }
        if (code.startsWith('===', i)) { tokens.push({ type: 'SYMBOL', value: '===', pos: tokStart }); i += 3; continue }
        if (code.startsWith('==', i)) { tokens.push({ type: 'SYMBOL', value: '==', pos: tokStart }); i += 2; continue }
        if (code.startsWith('!=', i)) { tokens.push({ type: 'SYMBOL', value: '!=', pos: tokStart }); i += 2; continue }
        if (code.startsWith('<=', i)) { tokens.push({ type: 'SYMBOL', value: '<=', pos: tokStart }); i += 2; continue }
        if (code.startsWith('>=', i)) { tokens.push({ type: 'SYMBOL', value: '>=', pos: tokStart }); i += 2; continue }
        if (code.startsWith('**', i)) { tokens.push({ type: 'SYMBOL', value: '**', pos: tokStart }); i += 2; continue }
        if (code.startsWith('++', i)) { tokens.push({ type: 'SYMBOL', value: '++', pos: tokStart }); i += 2; continue }
        if (code.startsWith('--', i)) { tokens.push({ type: 'SYMBOL', value: '--', pos: tokStart }); i += 2; continue }
        if ('=(){};,+-*/%!<>[]:'.includes(code[i])) {
            tokens.push({ type: 'SYMBOL', value: code[i], pos: tokStart })
            i++
            continue
        }
        throw new SyntaxError(`ValueError: unexpected ${code[i]} (position ${i})${showPos(i)}`)
    }
    return tokens
}

const expectName = (tokens, i, after) => {
    if (i >= tokens.length || tokens[i].type !== 'IDENTIFIER') {
        const t = tokens[i]
        const shown = t ? `${t.type}${t.value !== undefined ? ` "${t.value}"` : ""}${t.pos !== undefined ? showPos(t.pos) : ""}` : "EOF"
        throw new SyntaxError(`SyntaxError: expected name after "${after}"${shown ? `, got: ${shown}` : ""}`)
    }
    const name = tokens[i].value
    if (!syntax.varsNames.test(name)) {
        throw new SyntaxError(`NameError: invalid name: "${name}"${tokens[i].pos !== undefined ? showPos(tokens[i].pos) : ""}`)
    }
    return name
}

const expectSymbol = (tokens, i, sym) => {
    if (i >= tokens.length || tokens[i].type !== 'SYMBOL' || tokens[i].value !== sym) {
        const t = tokens[i]
        const shown = t ? `${t.type}${t.value !== undefined ? ` "${t.value}"` : ""}${t.pos !== undefined ? showPos(t.pos) : ""}` : "EOF"
        throw new SyntaxError(`SyntaxError: expected "${sym}" instead of: ${shown}`)
    }
}

const parsePrimary = (tokens, i) => {
    if (i >= tokens.length) {
        throw new SyntaxError(`SyntaxError: expected a value`)
    }
    const t = tokens[i]

    if (t.type === 'NOT') {
        const [operand, k] = parseExpression(tokens, i + 1, 0)
        return [{ type: 'NOT', value: operand }, k]
    }
    if (t.type === 'SYMBOL' && t.value === '-') {
        const [operand, k] = parsePrimary(tokens, i + 1)
        return [{ type: 'UNARY_MINUS', value: operand }, k]
    }
    if (t.type === 'SYMBOL' && (t.value === '++' || t.value === '--')) {
        const nt = tokens[i + 1]
        if (!nt || nt.type !== 'IDENTIFIER') {
            throw new SyntaxError(`SyntaxError: expected variable after prefix "${t.value}"`)
        }
        if (!syntax.varsNames.test(nt.value)) {
            throw new SyntaxError(`NameError: invalid name: "${nt.value}"`)
        }
        return [{ type: t.value === '++' ? 'PRE_INC' : 'PRE_DEC', name: nt.value }, i + 2]
    }
    if (t.type === 'SYMBOL' && t.value === '(') {
        const [inner, k] = parseExpression(tokens, i + 1)
        expectSymbol(tokens, k, ')')
        return [inner, k + 1]
    }
    if (t.type === 'SYMBOL' && t.value === '[') {
        i++
        const items = []
        if (tokens[i] && tokens[i].type === 'SYMBOL' && tokens[i].value === ']') {
            return [{ type: 'LIST', items }, i + 1]
        }
        while (true) {
            const [item, k] = parseExpression(tokens, i)
            items.push(item)
            i = k
            if (tokens[i] && tokens[i].type === 'SYMBOL' && tokens[i].value === ',') { i++; continue }
            expectSymbol(tokens, i, ']')
            return [{ type: 'LIST', items }, i + 1]
        }
    }
    if (t.type === 'SYMBOL' && t.value === '{') {
        objStack.push(t.pos)
        try {
            i++
            const props = []
            if (tokens[i] && tokens[i].type === 'SYMBOL' && tokens[i].value === '}') {
                return [{ type: 'OBJECT', props }, i + 1]
            }
            while (true) {
                if (i >= tokens.length || tokens[i].type !== 'IDENTIFIER') {
                    const kt = tokens[i]
                    const shown = kt ? `${kt.type}${kt.value !== undefined ? ` "${kt.value}"` : ""}${kt.pos !== undefined ? showPos(kt.pos) : ""}` : "EOF"
                    throw new SyntaxError(`SyntaxError: expected property name in object literal${shown ? `, got: ${shown}` : ""}`)
                }
                const key = tokens[i].value
                if (!syntax.varsNames.test(key)) {
                    throw new SyntaxError(`NameError: invalid property name: "${key}"`)
                }
                i++
                if (tokens[i] && tokens[i].type === 'SYMBOL' && tokens[i].value === ':') {
                    i++
                } else if (tokens[i] && tokens[i].type === 'SYMBOL' && (tokens[i].value === ',' || tokens[i].value === '}')) {
                    props.push({ key: key, value: { type: 'VARIABLE', value: key } })
                    if (tokens[i].value === ',') { i++; continue }
                    expectSymbol(tokens, i, '}')
                    return [{ type: 'OBJECT', props }, i + 1]
                } else if (tokens[i] && tokens[i].type === 'IDENTIFIER') {
                    throw new SyntaxError(`SyntaxError: missing ":" between "${key}" and "${tokens[i].value}"${tokens[i].pos !== undefined ? showPos(tokens[i].pos) : ""}`)
                } else {
                    expectSymbol(tokens, i, ':')
                }
                const [val, k] = parseExpression(tokens, i)
                props.push({ key: key, value: val })
                i = k
                if (tokens[i] && tokens[i].type === 'SYMBOL' && tokens[i].value === ',') { i++; continue }
                if (tokens[i] && tokens[i].type === 'IDENTIFIER') {
                    throw new SyntaxError(`SyntaxError: missing "," after value of "${key}"${tokens[i].pos !== undefined ? showPos(tokens[i].pos) : ""}`)
                }
                expectSymbol(tokens, i, '}')
                return [{ type: 'OBJECT', props }, i + 1]
            }
        } catch (e) {
            if (e instanceof SyntaxError && !e.message.includes("object literal opened")) {
                throw new SyntaxError(e.message + literalHint())
            }
            throw e
        } finally {
            objStack.pop()
        }
    }

    if (t.type === 'STRING' || t.type === 'NUMBER' || t.type === 'CHAR' || t.type === 'TRUE' || t.type === 'FALSE') {
        return [t, i + 1]
    }
    if (t.type === 'IDENTIFIER') {
        return [{ type: 'VARIABLE', value: t.value }, i + 1]
    }
    if (t.type === 'THIS') {
        return [{ type: 'THIS' }, i + 1]
    }
    if (t.type === 'NEW') {
        const nt = tokens[i + 1]
        if (nt && nt.type === 'FUNC_CALL') {
            const name = nt.value
            if (!syntax.varsNames.test(name)) {
                throw new SyntaxError(`NameError: invalid class name: "${name}"`)
            }
            let k = i + 2
            const args = []
            if (tokens[k] && tokens[k].type === 'SYMBOL' && tokens[k].value === ')') {
                k++
            } else {
                while (true) {
                    const [arg, m] = parseExpression(tokens, k)
                    args.push(arg)
                    k = m
                    if (tokens[k] && tokens[k].type === 'SYMBOL' && tokens[k].value === ',') { k++; continue }
                    expectSymbol(tokens, k, ')')
                    k++
                    break
                }
            }
            return [{ type: 'NEW', name: name, args: args }, k]
        }
        if (nt && nt.type === 'IDENTIFIER') {
            const name = nt.value
            if (!syntax.varsNames.test(name)) {
                throw new SyntaxError(`NameError: invalid class name: "${name}"`)
            }
            let k = i + 2
            expectSymbol(tokens, k, '(')
            k++
            const args = []
            if (tokens[k] && tokens[k].type === 'SYMBOL' && tokens[k].value === ')') {
                k++
            } else {
                while (true) {
                    const [arg, m] = parseExpression(tokens, k)
                    args.push(arg)
                    k = m
                    if (tokens[k] && tokens[k].type === 'SYMBOL' && tokens[k].value === ',') { k++; continue }
                    expectSymbol(tokens, k, ')')
                    k++
                    break
                }
            }
            return [{ type: 'NEW', name: name, args: args }, k]
        }
        const shown = nt ? `${nt.type}${nt.value !== undefined ? ` "${nt.value}"` : ""}` : "EOF"
        throw new SyntaxError(`SyntaxError: expected class name after "new", got: ${shown}`)
    }
    if (t.type === 'FUNC_CALL') {
        if (!syntax.varsNames.test(t.value)) {
            throw new SyntaxError(`NameError: invalid function name: "${t.value}"`)
        }
        const name = t.value
        i++
        const args = []
        if (tokens[i] && tokens[i].type === 'SYMBOL' && tokens[i].value === ')') {
            return [{ type: 'FUNC_CALL', name, args }, i + 1]
        }
        while (true) {
            const [arg, k] = parseExpression(tokens, i)
            args.push(arg)
            i = k
            if (tokens[i] && tokens[i].type === 'SYMBOL' && tokens[i].value === ',') { i++; continue }
            expectSymbol(tokens, i, ')')
            return [{ type: 'FUNC_CALL', name, args }, i + 1]
        }
    }
    throw new SyntaxError(`SyntaxError: unsupported value type: ${t.type}`)
}

const parsePostfix = (tokens, i, node) => {
    while (true) {
        const t = tokens[i]
        if (t && t.type === 'PRIVATE_NAME') {
            node = { type: 'PROP', target: node, key: t.value, private: true }
            i++
            continue
        }
        if (t && t.type === 'SYMBOL' && t.value === '[') {
            const [idx, k] = parseExpression(tokens, i + 1)
            expectSymbol(tokens, k, ']')
            node = { type: 'INDEX', target: node, index: idx }
            i = k + 1
            continue
        }
        if (t && t.type === 'SYMBOL' && t.value === '.') {
            const nt = tokens[i + 1]
            if (nt && nt.type === 'FUNC_CALL') {
                const methodName = nt.value
                if (!syntax.varsNames.test(methodName)) {
                    throw new SyntaxError(`NameError: invalid method name: "${methodName}"`)
                }
                i += 2
                const args = []
                if (tokens[i] && tokens[i].type === 'SYMBOL' && tokens[i].value === ')') {
                    i++
                } else {
                    while (true) {
                        const [arg, k] = parseExpression(tokens, i)
                        args.push(arg)
                        i = k
                        if (tokens[i] && tokens[i].type === 'SYMBOL' && tokens[i].value === ',') { i++; continue }
                        expectSymbol(tokens, i, ')')
                        i++
                        break
                    }
                }
                node = { type: 'PROP_CALL', target: node, method: methodName, args: args }
                continue
            }
            if (!nt || nt.type !== 'IDENTIFIER') {
                throw new SyntaxError(`SyntaxError: expected property name after "."`)
            }
            const key = nt.value
            if (!syntax.varsNames.test(key)) {
                throw new SyntaxError(`NameError: invalid property name: "${key}"`)
            }
            node = { type: 'PROP', target: node, key: key }
            i += 2
            continue
        }
        return [node, i]
    }
}

const getOp = (t) => {
    if (!t) return null
    if (t.type === 'SYMBOL' && opPrec[t.value] !== undefined) return t.value
    if (t.type === 'IDENTIFIER' && syntax.mathSyms[t.value] !== undefined) return syntax.mathSyms[t.value]
    return null
}

const parseExpression = (tokens, i, minPrec = -2) => {
    let left
    ;[left, i] = parsePrimary(tokens, i)
    ;[left, i] = parsePostfix(tokens, i, left)

    while (true) {
        const op = getOp(tokens[i])
        if (op === null || opPrec[op] < minPrec) break
        i++
        const nextMin = rightAssoc.has(op) ? opPrec[op] : opPrec[op] + 1
        let right
        ;[right, i] = parseExpression(tokens, i, nextMin)
        left = { type: 'MATH', op: op, left: left, right: right }
    }

    return [left, i]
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

const findMatchingParen = (tokens, start) => {
    let depth = 1
    let end = start + 1
    while (end < tokens.length && depth > 0) {
        if (tokens[end].type === 'SYMBOL') {
            if (tokens[end].value === '(') depth++
            else if (tokens[end].value === ')') depth--
        }
        end++
    }
    if (depth !== 0) {
        throw new SyntaxError(`SyntaxError: missing ")"`)
    }
    return end - 1
}

const splitTopLevel = (tokens) => {
    const parts = []
    let start = 0
    let parenDepth = 0
    let braceDepth = 0
    for (let k = 0; k < tokens.length; k++) {
        const tt = tokens[k]
        if (tt.type === 'SYMBOL') {
            if (tt.value === '(') parenDepth++
            else if (tt.value === ')') parenDepth--
            else if (tt.value === '{') braceDepth++
            else if (tt.value === '}') braceDepth--
            else if (tt.value === ',' && parenDepth === 0 && braceDepth === 0) {
                parts.push(tokens.slice(start, k))
                start = k + 1
            }
        }
    }
    parts.push(tokens.slice(start))
    return parts
}

const parseIfStatement = (tokens, i) => {
    i++
    const [cond, j] = parseExpression(tokens, i)
    i = j
    expectSymbol(tokens, i, '{')
    const closeIdx = findMatchingBrace(tokens, i)
    const thenBody = parseTokens(tokens.slice(i + 1, closeIdx))
    i = closeIdx + 1

    let elseBody = null
    if (tokens[i] && tokens[i].type === 'ELSE') {
        i++
        if (tokens[i] && tokens[i].type === 'IF') {
            const [nested, k] = parseIfStatement(tokens, i)
            elseBody = [nested]
            i = k
        } else {
            expectSymbol(tokens, i, '{')
            const elseClose = findMatchingBrace(tokens, i)
            elseBody = parseTokens(tokens.slice(i + 1, elseClose))
            i = elseClose + 1
        }
    }
    return [{ type: 'if', cond: cond, then: thenBody, else: elseBody }, i]
}

const parseForStatement = (tokens, i) => {
    i++
    expectSymbol(tokens, i, '(')
    const closeIdx = findMatchingParen(tokens, i)
    const inner = tokens.slice(i + 1, closeIdx)
    const parts = splitTopLevel(inner)
    if (parts.length !== 3) {
        throw new SyntaxError(`SyntaxError: for expects 3 parts separated by commas, got ${parts.length}`)
    }

    const init = parts[0].length > 0 ? parseTokens(parts[0]) : []

    let cond = null
    if (parts[1].length > 0) {
        const [c, k] = parseExpression(parts[1], 0)
        if (k < parts[1].length) {
            throw new SyntaxError(`SyntaxError: unexpected token in for condition`)
        }
        cond = c
    }

    const action = parts[2].length > 0 ? parseTokens(parts[2]) : []

    i = closeIdx + 1
    expectSymbol(tokens, i, '{')
    const bodyClose = findMatchingBrace(tokens, i)
    const body = parseTokens(tokens.slice(i + 1, bodyClose))
    i = bodyClose + 1

    return [{ type: 'for', init: init, cond: cond, action: action, body: body }, i]
}

const parseWhileStatement = (tokens, i) => {
    i++
    expectSymbol(tokens, i, '(')
    const closeIdx = findMatchingParen(tokens, i)
    const inner = tokens.slice(i + 1, closeIdx)
    let cond = null
    if (inner.length > 0) {
        const [c, k] = parseExpression(inner, 0)
        if (k < inner.length) {
            throw new SyntaxError(`SyntaxError: unexpected token in while condition`)
        }
        cond = c
    }

    i = closeIdx + 1
    expectSymbol(tokens, i, '{')
    const bodyClose = findMatchingBrace(tokens, i)
    const body = parseTokens(tokens.slice(i + 1, bodyClose))
    i = bodyClose + 1

    return [{ type: 'while', cond: cond, body: body }, i]
}

const parseTryStatement = (tokens, i) => {
    i++
    expectSymbol(tokens, i, '{')
    const closeIdx = findMatchingBrace(tokens, i)
    const bodyTokens = tokens.slice(i + 1, closeIdx)
    i = closeIdx + 1

    if (!tokens[i] || tokens[i].type !== 'CATCH') {
        const t = tokens[i]
        const shown = t ? `${t.type}${t.value !== undefined ? ` "${t.value}"` : ""}${t.pos !== undefined ? showPos(t.pos) : ""}` : "EOF"
        throw new SyntaxError(`SyntaxError: expected "catch" after try block${shown ? `, got: ${shown}` : ""}`)
    }
    i++
    expectSymbol(tokens, i, '(')
    i++

    let catchVar = null
    if (tokens[i] && tokens[i].type === 'IDENTIFIER') {
        if (tokens[i + 1] && tokens[i + 1].type === 'IDENTIFIER') {
            if (tokens[i].value !== 'Error') {
                throw new SyntaxError(`SyntaxError: only "Error" is supported in catch, got "${tokens[i].value}"${tokens[i].pos !== undefined ? showPos(tokens[i].pos) : ""}`)
            }
            catchVar = tokens[i + 1].value
            i += 2
        } else {
            catchVar = tokens[i].value
            i++
        }
    }
    if (catchVar === null) {
        const t = tokens[i]
        const shown = t ? `${t.type}${t.value !== undefined ? ` "${t.value}"` : ""}${t.pos !== undefined ? showPos(t.pos) : ""}` : "EOF"
        throw new SyntaxError(`SyntaxError: expected variable name in catch${shown ? `, got: ${shown}` : ""}`)
    }
    if (!syntax.varsNames.test(catchVar)) {
        throw new SyntaxError(`NameError: invalid name: "${catchVar}"`)
    }
    expectSymbol(tokens, i, ')')
    i++
    expectSymbol(tokens, i, '{')
    const catchClose = findMatchingBrace(tokens, i)
    const catchTokens = tokens.slice(i + 1, catchClose)
    i = catchClose + 1

    return [{ type: 'try-catch', body: parseTokens(bodyTokens), catchVar: catchVar, catchBody: parseTokens(catchTokens) }, i]
}

const parseClassStatement = (tokens, i) => {
    i++
    const name = expectName(tokens, i, 'class')
    i++
    expectSymbol(tokens, i, '{')
    const closeIdx = findMatchingBrace(tokens, i)
    const bodyTokens = tokens.slice(i + 1, closeIdx)

    const methods = []
    const privateFields = []
    let k = 0
    while (k < bodyTokens.length) {
        if (bodyTokens[k].type === 'SYMBOL' && bodyTokens[k].value === ';') { k++; continue }
        const bt = bodyTokens[k]
        if (bt.type === 'PRIVATE_NAME') {
            const fname = bt.value
            if (!syntax.varsNames.test(fname)) {
                throw new SyntaxError(`NameError: invalid private field name: "${fname}"`)
            }
            if (privateFields.some(f => f.name === fname)) {
                throw new SyntaxError(`SyntaxError: private field "#${fname}" is already declared in class ${name}${bt.pos !== undefined ? showPos(bt.pos) : ""}`)
            }
            k++
            let init = null
            if (bodyTokens[k] && bodyTokens[k].type === 'SYMBOL' && bodyTokens[k].value === '=') {
                k++
                const [v, m2] = parseExpression(bodyTokens, k)
                init = v
                k = m2
            }
            privateFields.push({ name: fname, init: init })
            continue
        }
        if (bt.type !== 'FUNC_CALL') {
            const shown = `${bt.type}${bt.value !== undefined ? ` "${bt.value}"` : ""}${bt.pos !== undefined ? showPos(bt.pos) : ""}`
            throw new SyntaxError(`SyntaxError: expected method name in class body, got: ${shown}`)
        }
        const methodName = bt.value
        if (!syntax.varsNames.test(methodName)) {
            throw new SyntaxError(`NameError: invalid method name: "${methodName}"`)
        }
        k++
        const params = []
        if (bodyTokens[k] && bodyTokens[k].type === 'SYMBOL' && bodyTokens[k].value === ')') {
            k++
        } else {
            while (true) {
                const p = expectName(bodyTokens, k, `"${methodName}" (parameter)`)
                params.push(p)
                k++
                if (bodyTokens[k] && bodyTokens[k].type === 'SYMBOL' && bodyTokens[k].value === ',') { k++; continue }
                expectSymbol(bodyTokens, k, ')')
                k++
                break
            }
        }
        expectSymbol(bodyTokens, k, '{')
        const mClose = findMatchingBrace(bodyTokens, k)
        const methodBody = parseTokens(bodyTokens.slice(k + 1, mClose))
        k = mClose + 1
        methods.push({
            name: methodName,
            params: params,
            body: methodBody,
            isCtor: methodName === 'constructor'
        })
    }

    return [{ type: 'class-create', name: name, methods: methods, privateFields: privateFields }, closeIdx + 1]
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
            const [value, j] = parseExpression(tokens, i)
            i = j
            ast.push({
                type: 'var-create',
                prefix: prefix,
                name: name,
                value: value
            })

        } else if (t.type === 'IDENTIFIER' && tokens[i + 1] && tokens[i + 1].type === 'SYMBOL' && tokens[i + 1].value === '=') {
            const name = t.value
            if (!syntax.varsNames.test(name)) {
                throw new SyntaxError(`NameError: invalid name: "${name}"`)
            }
            i += 2
            const [value, j] = parseExpression(tokens, i)
            i = j
            ast.push({
                type: 'assign',
                name: name,
                value: value
            })
        } else if (t.type === 'IDENTIFIER' && tokens[i + 1] && tokens[i + 1].type === 'SYMBOL' && (tokens[i + 1].value === '[' || tokens[i + 1].value === '.')) {
            let node
            ;[node, i] = parsePostfix(tokens, i + 1, { type: 'VARIABLE', value: t.value })
            if (node.type === 'PROP_CALL') {
                ast.push({
                    type: 'method-call',
                    target: node.target,
                    method: node.method,
                    args: node.args
                })
            } else {
                expectSymbol(tokens, i, '=')
                i++
                const [value, j] = parseExpression(tokens, i)
                if (node.type === 'PROP') {
                    ast.push({ type: 'prop-assign', target: node, value: value })
                } else if (node.type === 'INDEX') {
                    ast.push({ type: 'index-assign', target: node, value: value })
                } else {
                    throw new SyntaxError(`SyntaxError: cannot assign to this expression`)
                }
                i = j
            }
        } else if (t.type === 'THIS' && tokens[i + 1] && (tokens[i + 1].type === 'PRIVATE_NAME' || (tokens[i + 1].type === 'SYMBOL' && (tokens[i + 1].value === '[' || tokens[i + 1].value === '.')))) {
            let node
            ;[node, i] = parsePostfix(tokens, i + 1, { type: 'THIS' })
            if (i < tokens.length && tokens[i].type === 'SYMBOL' && tokens[i].value === '=') {
                i++
                const [value, j] = parseExpression(tokens, i)
                if (node.type === 'PROP') {
                    ast.push({ type: 'prop-assign', target: node, value: value })
                } else if (node.type === 'INDEX') {
                    ast.push({ type: 'index-assign', target: node, value: value })
                } else {
                    throw new SyntaxError(`SyntaxError: cannot assign to this expression`)
                }
                i = j
            } else {
                throw new SyntaxError(`SyntaxError: unexpected token after "this" property`)
            }
        } else if (t.type === 'IDENTIFIER' && tokens[i + 1] && tokens[i + 1].type === 'SYMBOL' && (tokens[i + 1].value === '++' || tokens[i + 1].value === '--')) {
            const name = t.value
            if (!syntax.varsNames.test(name)) {
                throw new SyntaxError(`NameError: invalid name: "${name}"`)
            }
            const op = tokens[i + 1].value
            i += 2
            ast.push({
                type: 'incdec',
                name: name,
                op: op
            })
        } else if (t.type === 'EVENT') {
            i++
            const name = expectName(tokens, i, 'event')
            i++
            expectSymbol(tokens, i, '{')
            const closeIdx = findMatchingBrace(tokens, i)
            const bodyTokens = tokens.slice(i + 1, closeIdx)
            i = closeIdx + 1
            ast.push({
                type: 'event-create',
                name: name,
                body: parseTokens(bodyTokens)
            })
        } else if (t.type === 'SEND') {
            i++
            expectSymbol(tokens, i, '(')
            i++
            const name = expectName(tokens, i, 'send')
            i++
            expectSymbol(tokens, i, ')')
            i++
            ast.push({
                type: 'send',
                name: name
            })
        } else if (t.type === 'FOR') {
            const [node, k] = parseForStatement(tokens, i)
            i = k
            ast.push(node)
        } else if (t.type === 'WHILE') {
            const [node, k] = parseWhileStatement(tokens, i)
            i = k
            ast.push(node)
        } else if (t.type === 'TRY') {
            const [node, k] = parseTryStatement(tokens, i)
            i = k
            ast.push(node)
        } else if (t.type === 'CLASS') {
            const [node, k] = parseClassStatement(tokens, i)
            i = k
            ast.push(node)
        } else if (t.type === 'NEW') {
            const [node, k] = parsePrimary(tokens, i)
            i = k
            ast.push({
                type: 'new-call',
                name: node.name,
                args: node.args
            })
        } else if (t.type === 'BREAK') {
            i++
            ast.push({ type: 'break' })
        } else if (t.type === 'CONTINUE') {
            i++
            ast.push({ type: 'continue' })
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
        } else if (t.type === 'RETURN') {
            i++
            let value = null
            const nt = tokens[i]
            const startsValue = nt && (
                nt.type === 'STRING' || nt.type === 'NUMBER' || nt.type === 'CHAR' ||
                nt.type === 'TRUE' || nt.type === 'FALSE' ||
                nt.type === 'IDENTIFIER' || nt.type === 'FUNC_CALL' || nt.type === 'NOT' ||
                nt.type === 'NEW' || nt.type === 'THIS' ||
                (nt.type === 'SYMBOL' && (nt.value === '-' || nt.value === '++' || nt.value === '--' || nt.value === '(' || nt.value === '[' || nt.value === '{' || opPrec[nt.value] !== undefined))
            )
            if (startsValue) {
                const [val, j] = parseExpression(tokens, i)
                value = val
                i = j
            }
            ast.push({
                type: 'return',
                value: value
            })
        } else if (t.type === 'IF') {
            const [node, k] = parseIfStatement(tokens, i)
            i = k
            ast.push(node)
        } else if (t.type === 'FUNC_CALL') {
            const [callNode, j] = parsePrimary(tokens, i)
            i = j
            ast.push({
                type: 'func-call',
                name: callNode.name,
                args: callNode.args
            })
        } else if (t.type === 'FUNC') {
            const keyword = t.value
            i++
            if (i >= tokens.length || (tokens[i].type !== 'IDENTIFIER' && tokens[i].type !== 'FUNC_CALL')) {
                throw new SyntaxError(`SyntaxError: expected function name after "${keyword}"`)
            }
            const name = tokens[i].value
            if (!syntax.varsNames.test(name)) {
                throw new SyntaxError(`NameError: invalid name: "${name}"`)
            }
            const nameWasCall = tokens[i].type === 'FUNC_CALL'
            i++
            if (!nameWasCall) {
                expectSymbol(tokens, i, '(')
                i++
            }
            const params = []
            if (tokens[i] && tokens[i].type === 'SYMBOL' && tokens[i].value === ')') {
                i++
            } else {
                while (true) {
                    const p = expectName(tokens, i, `"${name}" (parameter)`)
                    params.push(p)
                    i++
                    if (tokens[i] && tokens[i].type === 'SYMBOL' && tokens[i].value === ',') { i++; continue }
                    expectSymbol(tokens, i, ')')
                    i++
                    break
                }
            }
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

export const debugTokens = (code) => tokenize(code)