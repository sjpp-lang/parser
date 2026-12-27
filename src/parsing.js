import * as syntax from "./syntax.js"

let src = ""
let objStack = []

const sortedComments = [...syntax.comments].sort((a, b) => b.length - a.length)

const isWordChar = (ch) => /[A-Za-z0-9_]/.test(ch)

const opPrec = {
    "||": -2,
    "&&": -1,
    "==": 0, "===": 0, "!=": 0, "!==": 0, ">": 0, "<": 0, ">=": 0, "<=": 0,
    "+": 1, "-": 1,
    "*": 2, "/": 2, "%": 2,
    "**": 3
}
const rightAssoc = new Set(["**"])

const mathWordKeys = new Set(Object.keys(syntax.mathSyms))

const valueKeywords = { true: 'TRUE', false: 'FALSE' }
const valueKeywordsSorted = Object.keys(valueKeywords).sort((a, b) => b.length - a.length)

const compoundOps = new Set(syntax.compoundOps)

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

const canEndStatement = (tok) => {
    if (!tok) return false
    if (['NUMBER', 'STRING', 'CHAR', 'TRUE', 'FALSE', 'IDENTIFIER',
         'FUNC_CALL', 'THIS', 'RETURN', 'THROW'].includes(tok.type)) return true
    if (tok.type === 'SYMBOL' && [')', ']', '}', '++', '--'].includes(tok.value)) return true
    return false
}

const skipNl = (tokens, i) => {
    while (tokens[i] && tokens[i].type === 'NL') i++
    return i
}

export const tokenize = (code) => {
    src = code
    const tokens = []
    let i = 0
    const len = code.length

    while (i < len) {
        if (code[i] === ' ' || code[i] === '\t' || code[i] === '\r') {
            i++
            continue
        }
        if (code[i] === '\n') {
            const prev = tokens[tokens.length - 1]
            if (canEndStatement(prev)) tokens.push({ type: 'NL', pos: i })
            i++
            continue
        }
        const tokStart = i
        const installStr = syntax.installTitle.startsWith('#') ? syntax.installTitle : '#' + syntax.installTitle
        if (code.startsWith(installStr, i)) {
            tokens.push({ type: 'IMPORT', value: installStr, pos: tokStart })
            i += installStr.length
            continue
        }
        const importStr = syntax.importTitle.startsWith('#') ? syntax.importTitle : '#' + syntax.importTitle
        if (code.startsWith(importStr, i)) {
            tokens.push({ type: 'IMPORT_FROM', value: importStr, pos: tokStart })
            i += importStr.length
            continue
        }
        let skipped = false
        for (const c of sortedComments) {
            if (code.slice(i, i + c.length) === c) {
                i += c.length
                while (i < len && code[i] !== '\n') i++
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
        const rk = syntax.repeatKeyword
        if (rk !== undefined && code.startsWith(rk, i) && !isWordChar(code[i + rk.length] || ' ')) {
            tokens.push({ type: 'REPEAT', value: rk, pos: tokStart })
            i += rk.length
            matched = true
        }
        if (matched) continue
        const swk = syntax.switchKeyword
        if (swk !== undefined && code.startsWith(swk, i) && !isWordChar(code[i + swk.length] || ' ')) {
            tokens.push({ type: 'SWITCH', value: swk, pos: tokStart })
            i += swk.length
            matched = true
        }
        if (matched) continue
        const ckw = syntax.caseKeyword
        if (ckw !== undefined && code.startsWith(ckw, i) && !isWordChar(code[i + ckw.length] || ' ')) {
            tokens.push({ type: 'CASE', value: ckw, pos: tokStart })
            i += ckw.length
            matched = true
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
                    if (code.startsWith('!=', i) || code.startsWith('!==', i)) continue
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
                } else if (!isWord) {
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
        if (sm && sm.index === 0) { tokens.push({ type: 'STRING', value: syntax.unescapeString(sm[1]), pos: tokStart }); i += sm[0].length; continue }
        const cm = code.slice(i).match(syntax.charRegex)
        if (cm && cm.index === 0) {
            const ch = syntax.unescapeString(cm[1])
            if (ch.length !== 1) {
                throw new SyntaxError(`SyntaxError: char literal must contain exactly one character${showPos(tokStart)}`)
            }
            tokens.push({ type: 'CHAR', value: ch, pos: tokStart })
            i += cm[0].length
            continue
        }
        if (code[i] === '.' && /[A-Za-z_#]/.test(code[i + 1] || ' ')) {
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
        if (code[i] === '#' && /[A-Za-z_]/.test(code[i + 1] || ' ')) {
            let j = i + 1
            while (j < len && isWordChar(code[j])) j++
            tokens.push({ type: 'PRIVATE_NAME', value: code.slice(i + 1, j), pos: tokStart })
            i = j
            continue
        }
        let j = i
        while (j < len && /[A-Za-z0-9_]/.test(code[j])) j++
        const word = code.slice(i, j)
        if (mathWordKeys.has(word)) {
            tokens.push({ type: 'SYMBOL', value: syntax.mathSyms[word], pos: tokStart })
            i = j
            continue
        }
        if (word === 'try') { tokens.push({ type: 'TRY', value: word, pos: tokStart }); i = j; continue }
        if (word === 'catch') { tokens.push({ type: 'CATCH', value: word, pos: tokStart }); i = j; continue }
        if (word === 'throw') { tokens.push({ type: 'THROW', value: word, pos: tokStart }); i = j; continue }
        if (word === 'class') { tokens.push({ type: 'CLASS', value: word, pos: tokStart }); i = j; continue }
        if (word === 'new') { tokens.push({ type: 'NEW', value: word, pos: tokStart }); i = j; continue }
        if (word === 'this') { tokens.push({ type: 'THIS', value: word, pos: tokStart }); i = j; continue }
        if (word === 'as') { tokens.push({ type: 'AS', value: word, pos: tokStart }); i = j; continue }
        if (word === 'from') { tokens.push({ type: 'FROM', value: word, pos: tokStart }); i = j; continue }
        if (word === 'foreach') { tokens.push({ type: 'FOREACH', value: word, pos: tokStart }); i = j; continue }
        if (syntax.varsNames.test(word)) {
            tokens.push({ type: 'IDENTIFIER', value: word, pos: tokStart })
            i = j
            continue
        }
        if (code.startsWith('&&', i)) { tokens.push({ type: 'SYMBOL', value: '&&', pos: tokStart }); i += 2; continue }
        if (code.startsWith('||', i)) { tokens.push({ type: 'SYMBOL', value: '||', pos: tokStart }); i += 2; continue }
        if (code.startsWith('===', i)) { tokens.push({ type: 'SYMBOL', value: '===', pos: tokStart }); i += 3; continue }
        if (code.startsWith('!==', i)) { tokens.push({ type: 'SYMBOL', value: '!==', pos: tokStart }); i += 3; continue }
        if (code.startsWith('==', i)) { tokens.push({ type: 'SYMBOL', value: '==', pos: tokStart }); i += 2; continue }
        if (code.startsWith('!=', i)) { tokens.push({ type: 'SYMBOL', value: '!=', pos: tokStart }); i += 2; continue }
        if (code.startsWith('<=', i)) { tokens.push({ type: 'SYMBOL', value: '<=', pos: tokStart }); i += 2; continue }
        if (code.startsWith('>=', i)) { tokens.push({ type: 'SYMBOL', value: '>=', pos: tokStart }); i += 2; continue }
        if (code.startsWith('**', i)) { tokens.push({ type: 'SYMBOL', value: '**', pos: tokStart }); i += 2; continue }
        if (code.startsWith('++', i)) { tokens.push({ type: 'SYMBOL', value: '++', pos: tokStart }); i += 2; continue }
        if (code.startsWith('--', i)) { tokens.push({ type: 'SYMBOL', value: '--', pos: tokStart }); i += 2; continue }
        for (const op of syntax.compoundOps) {
            if (code.startsWith(op, i)) {
                tokens.push({ type: 'SYMBOL', value: op, pos: tokStart })
                i += op.length
                matched = true
                break
            }
        }
        if (matched) continue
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
        const shown = t ? `${t.type}${t.value !== undefined ? ` "${t.value}"` : ""}` : "EOF"
        throw new SyntaxError(`SyntaxError: expected "${sym}" instead of: ${shown}`)
    }
}

const parseExpression = (tokens, i, minPrec = 0, opts = {}) => {
    let [left, j] = parseUnary(tokens, i, opts)
    while (true) {
        const t = tokens[j]
        if (!t || t.type !== 'SYMBOL') break
        if (opts.stopBrace && t.value === '{') break
        const op = t.value
        if (!(op in opPrec)) break
        if (opts.nlOk !== true && tokens[j - 1] && tokens[j - 1].type === 'NL') break
        const prec = opPrec[op]
        if (prec < minPrec) break
        j++
        const nextMin = rightAssoc.has(op) ? prec : prec + 1
        const [right, k] = parseExpression(tokens, j, nextMin, opts)
        left = { type: 'MATH', op, left, right }
        j = k
    }
    return [left, j]
}

const parsePostfix = (tokens, node, i, opts = {}) => {
    while (true) {
        const t = tokens[i]
        if (t && t.type === 'PRIVATE_NAME') {
            node = { type: 'PROP', target: node, key: t.value, private: true }
            i++
            continue
        }
        // перенос строки перед "." разрешает цепочку методов с новой строки
        if (t && t.type === 'NL' && tokens[i + 1] && tokens[i + 1].type === 'SYMBOL' && tokens[i + 1].value === '.') {
            i++
            continue
        }
        if (t && t.type === 'SYMBOL' && t.value === '.') {
            const nt = tokens[i + 1]
            if (nt && nt.type === 'IDENTIFIER') {
                if (tokens[i + 2] && tokens[i + 2].type === 'SYMBOL' && tokens[i + 2].value === '(') {
                    const [args, k] = parseArgsFrom(tokens, i + 3)
                    node = { type: 'PROP_CALL', target: node, method: nt.value, args }
                    i = k
                    continue
                }
                node = { type: 'PROP', target: node, key: nt.value }
                i += 2
                continue
            }
            if (nt && nt.type === 'PRIVATE_NAME') {
                node = { type: 'PROP', target: node, key: nt.value, private: true }
                i += 2
                continue
            }
            throw new SyntaxError(`SyntaxError: expected property name after "."${nt && nt.pos !== undefined ? showPos(nt.pos) : ""}`)
        }
        if (t && t.type === 'SYMBOL' && t.value === '[') {
            const [idx, k] = parseExpression(tokens, i + 1, 0, { ...opts, nlOk: true })
            expectSymbol(tokens, k, ']')
            node = { type: 'INDEX', target: node, index: idx }
            i = k + 1
            continue
        }
        if (t && t.type === 'SYMBOL' && t.value === '(') {
            const [args, k] = parseArgsFrom(tokens, i + 1)
            if (node.type === 'VARIABLE') {
                node = { type: 'FUNC_CALL', name: node.value, args }
            } else {
                node = { type: 'CALL', callee: node, args }
            }
            i = k
            continue
        }
        // постфиксный ++/--: только инструкция, значения не возвращает
        if (t && t.type === 'SYMBOL' && (t.value === '++' || t.value === '--')) {
            if (node.type === 'VARIABLE') {
                return [{ type: 'POST_INCDEC', op: t.value, name: node.value }, i + 1]
            }
            throw new SyntaxError(`SyntaxError: postfix "${t.value}" can only be applied to a variable${t.pos !== undefined ? showPos(t.pos) : ""}`)
        }
        return [node, i]
    }
}

const parseArgsFrom = (tokens, i) => {
    const args = []
    i = skipNl(tokens, i)
    if (tokens[i] && tokens[i].type === 'SYMBOL' && tokens[i].value === ')') return [args, i + 1]
    while (true) {
        const [a, k] = parseExpression(tokens, i, 0, { nlOk: true })
        args.push(a)
        i = skipNl(tokens, k)
        if (tokens[i] && tokens[i].type === 'SYMBOL' && tokens[i].value === ',') { i = skipNl(tokens, i + 1); continue }
        expectSymbol(tokens, i, ')')
        return [args, i + 1]
    }
}

const parsePrimary = (tokens, i, opts = {}) => {
    if (i >= tokens.length) {
        throw new SyntaxError(`SyntaxError: expected a value`)
    }
    const t = tokens[i]

    if (t.type === 'NUMBER') return [{ type: 'NUMBER', value: t.value }, i + 1]
    if (t.type === 'STRING') return [{ type: 'STRING', value: t.value }, i + 1]
    if (t.type === 'CHAR') return [{ type: 'CHAR', value: t.value }, i + 1]
    if (t.type === 'TRUE') return [{ type: 'TRUE' }, i + 1]
    if (t.type === 'FALSE') return [{ type: 'FALSE' }, i + 1]
    if (t.type === 'IDENTIFIER') return [{ type: 'VARIABLE', value: t.value }, i + 1]
    if (t.type === 'THIS') return [{ type: 'THIS' }, i + 1]
    if (t.type === 'FUNC_CALL') {
        const [args, k] = parseArgsFrom(tokens, i + 1)
        return [{ type: 'FUNC_CALL', name: t.value, args }, k]
    }
    if (t.type === 'NEW') {
        const nt = tokens[i + 1]
        if (nt && nt.type === 'IDENTIFIER') {
            const name = nt.value
            if (!syntax.varsNames.test(name)) {
                throw new SyntaxError(`NameError: invalid class name: "${name}"`)
            }
            expectSymbol(tokens, i + 2, '(')
            const [args, k] = parseArgsFrom(tokens, i + 3)
            return [{ type: 'NEW', name: name, args: args }, k]
        }
        const shown = nt ? `${nt.type}${nt.value !== undefined ? ` "${nt.value}"` : ""}` : "EOF"
        throw new SyntaxError(`SyntaxError: expected class name after "new", got: ${shown}`)
    }
    if (t.type === 'SYMBOL' && t.value === '(') {
        const k0 = skipNl(tokens, i + 1)
        const [inner, k] = parseExpression(tokens, k0, 0, { ...opts, nlOk: true })
        const k2 = skipNl(tokens, k)
        expectSymbol(tokens, k2, ')')
        return [inner, k2 + 1]
    }
    if (t.type === 'SYMBOL' && t.value === '[') {
        const items = []
        let k = skipNl(tokens, i + 1)
        if (tokens[k] && tokens[k].type === 'SYMBOL' && tokens[k].value === ']') {
            return [{ type: 'LIST', items }, k + 1]
        }
        while (true) {
            const [item, k2] = parseExpression(tokens, k, 0, { ...opts, nlOk: true })
            items.push(item)
            k = skipNl(tokens, k2)
            if (tokens[k] && tokens[k].type === 'SYMBOL' && tokens[k].value === ',') { k = skipNl(tokens, k + 1); continue }
            expectSymbol(tokens, k, ']')
            return [{ type: 'LIST', items }, k + 1]
        }
    }
    if (t.type === 'SYMBOL' && t.value === '{') {
        if (opts.stopBrace) {
            throw new SyntaxError(`SyntaxError: expected block start, got object literal${t.pos !== undefined ? showPos(t.pos) : ""}`)
        }
        objStack.push(t.pos)
        try {
            const props = []
            let k = skipNl(tokens, i + 1)
            if (tokens[k] && tokens[k].type === 'SYMBOL' && tokens[k].value === '}') {
                return [{ type: 'OBJECT', props }, k + 1]
            }
            while (true) {
                const kt = tokens[k]
                if (!kt || (kt.type !== 'IDENTIFIER' && kt.type !== 'STRING' && kt.type !== 'NUMBER')) {
                    throw new SyntaxError(`SyntaxError: expected property name in object literal${kt && kt.pos !== undefined ? showPos(kt.pos) : ""}${literalHint()}`)
                }
                const key = kt.value
                k = skipNl(tokens, k + 1)
                expectSymbol(tokens, k, ':')
                const [v, k2] = parseExpression(tokens, k + 1, 0, { nlOk: true })
                props.push({ key, value: v })
                k = skipNl(tokens, k2)
                if (tokens[k] && tokens[k].type === 'SYMBOL' && tokens[k].value === ',') { k = skipNl(tokens, k + 1); continue }
                expectSymbol(tokens, k, '}')
                return [{ type: 'OBJECT', props }, k + 1]
            }
        } finally {
            objStack.pop()
        }
    }
    throw new SyntaxError(`SyntaxError: unexpected token: ${t.type}${t.value !== undefined ? ` "${t.value}"` : ""}${t.pos !== undefined ? showPos(t.pos) : ""}`)
}

const parseUnary = (tokens, i, opts = {}) => {
    if (i >= tokens.length) {
        throw new SyntaxError(`SyntaxError: expected a value`)
    }
    const t = tokens[i]
    if (t.type === 'NOT') {
        const [operand, k] = parseUnary(tokens, i + 1, opts)
        return [{ type: 'NOT', value: operand }, k]
    }
    if (t.type === 'SYMBOL' && t.value === '-') {
        const [operand, k] = parseUnary(tokens, i + 1, opts)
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
    const [node, k] = parsePrimary(tokens, i, opts)
    return parsePostfix(tokens, node, k, opts)
}

const parseParams = (tokens, i) => {
    const params = []
    i = skipNl(tokens, i)
    if (tokens[i] && tokens[i].type === 'SYMBOL' && tokens[i].value === ')') return [params, i + 1]
    while (true) {
        if (i >= tokens.length || tokens[i].type !== 'IDENTIFIER') {
            const t = tokens[i]
            throw new SyntaxError(`SyntaxError: expected parameter name${t && t.pos !== undefined ? showPos(t.pos) : ""}`)
        }
        const p = tokens[i].value
        if (!syntax.varsNames.test(p)) {
            throw new SyntaxError(`NameError: invalid parameter name: "${p}"`)
        }
        params.push(p)
        i = skipNl(tokens, i + 1)
        if (tokens[i] && tokens[i].type === 'SYMBOL' && tokens[i].value === ',') { i = skipNl(tokens, i + 1); continue }
        expectSymbol(tokens, i, ')')
        return [params, i + 1]
    }
}

const parseBlock = (tokens, i) => {
    i = skipNl(tokens, i)
    expectSymbol(tokens, i, '{')
    const [stmts, k] = parseStatements(tokens, i + 1, ['}'])
    if (k >= tokens.length) {
        throw new SyntaxError(`SyntaxError: expected "}" to close block`)
    }
    return [stmts, k + 1]
}

const parseCond = (tokens, i) => {
    if (tokens[i] && tokens[i].type === 'SYMBOL' && tokens[i].value === '(') {
        return parseExpression(tokens, i, 0, {})
    }
    return parseExpression(tokens, i, 0, { stopBrace: true })
}

const parseStatements = (tokens, i, stopTokens) => {
    const stmts = []
    while (i < tokens.length) {
        const t = tokens[i]
        if (t.type === 'NL') { i++; continue }
        if (t.type === 'SYMBOL' && stopTokens.includes(t.value)) break
        const [stmt, k] = parseStatement(tokens, i)
        stmts.push(stmt)
        i = k
    }
    return [stmts, i]
}

const parseStatement = (tokens, i) => {
    const t = tokens[i]
    if (t.type === 'IMPORT') return parseImportStmt(tokens, i)
    if (t.type === 'IMPORT_FROM') return parseImportFrom(tokens, i)
    if (t.type === 'TYPE' || t.type === 'TYPE_WITH_NUMBER') return parseVarCreate(tokens, i)
    if (t.type === 'FUNC') return parseFuncCreate(tokens, i)
    if (t.type === 'CLASS') return parseClassStmt(tokens, i)
    if (t.type === 'IF') return parseIf(tokens, i)
    if (t.type === 'WHILE') return parseWhile(tokens, i)
    if (t.type === 'FOR') return parseFor(tokens, i)
    if (t.type === 'REPEAT') return parseRepeat(tokens, i)
    if (t.type === 'SWITCH') return parseSwitch(tokens, i)
    if (t.type === 'FOREACH') return parseForeach(tokens, i)
    if (t.type === 'RETURN') return parseReturn(tokens, i)
    if (t.type === 'BREAK') return [{ type: 'break' }, i + 1]
    if (t.type === 'CONTINUE') return [{ type: 'continue' }, i + 1]
    if (t.type === 'TRY') return parseTryCatch(tokens, i)
    if (t.type === 'THROW') return parseThrow(tokens, i)
    if (t.type === 'EVENT') return parseEventCreate(tokens, i)
    if (t.type === 'SEND') return parseSend(tokens, i)
    if (t.type === 'ELSE') {
        throw new SyntaxError(`SyntaxError: unexpected "else"${t.pos !== undefined ? showPos(t.pos) : ""}`)
    }
    if (t.type === 'IDENTIFIER' || t.type === 'THIS' || t.type === 'FUNC_CALL' || t.type === 'PRIVATE_NAME' || t.type === 'NOT' || t.type === 'NUMBER' || t.type === 'STRING' || t.type === 'CHAR' || t.type === 'TRUE' || t.type === 'FALSE' || t.type === 'NEW' || (t.type === 'SYMBOL' && (t.value === '(' || t.value === '-' || t.value === '++' || t.value === '--'))) {
        return parseExprStatement(tokens, i)
    }
    throw new SyntaxError(`SyntaxError: unexpected token: ${t.type}${t.value !== undefined ? ` "${t.value}"` : ""}${t.pos !== undefined ? showPos(t.pos) : ""}`)
}

const parseExprStatement = (tokens, i) => {
    const [expr, k] = parseUnary(tokens, i, {})
    const nt = tokens[k]
    if (nt && nt.type === 'SYMBOL' && nt.value === '=') {
        const [value, k2] = parseExpression(tokens, k + 1, 0, {})
        if (expr.type === 'VARIABLE') return [{ type: 'assign', name: expr.value, value }, k2]
        if (expr.type === 'PROP') return [{ type: 'prop-assign', target: expr, value }, k2]
        if (expr.type === 'INDEX') return [{ type: 'index-assign', target: expr, value }, k2]
        throw new SyntaxError(`SyntaxError: cannot assign to this expression`)
    }
    if (nt && nt.type === 'SYMBOL' && compoundOps.has(nt.value)) {
        const [value, k2] = parseExpression(tokens, k + 1, 0, {})
        if (expr.type === 'VARIABLE') return [{ type: 'compound-assign', op: nt.value, name: expr.value, value }, k2]
        if (expr.type === 'PROP') return [{ type: 'compound-assign', op: nt.value, target: expr, value }, k2]
        if (expr.type === 'INDEX') return [{ type: 'compound-assign', op: nt.value, target: expr, value }, k2]
        throw new SyntaxError(`SyntaxError: cannot assign to this expression`)
    }
    if (nt && nt.type === 'SYMBOL' && (nt.value === '++' || nt.value === '--') && expr.type === 'VARIABLE') {
        return [{ type: 'incdec', name: expr.value, op: nt.value }, k + 1]
    }
    if (expr.type === 'PRE_INC' || expr.type === 'PRE_DEC') {
        return [{ type: 'incdec', name: expr.name, op: expr.type === 'PRE_INC' ? '++' : '--' }, k]
    }
    if (expr.type === 'POST_INCDEC') {
        return [{ type: 'incdec', name: expr.name, op: expr.op }, k]
    }
    if (expr.type === 'FUNC_CALL') return [{ type: 'func-call', name: expr.name, args: expr.args }, k]
    if (expr.type === 'PROP_CALL') return [{ type: 'method-call', target: expr.target, method: expr.method, args: expr.args }, k]
    if (expr.type === 'NEW') return [{ type: 'new-call', name: expr.name, args: expr.args }, k]
    if (expr.type === 'CALL') return [{ type: 'call-statement', callee: expr.callee, args: expr.args }, k]
    throw new SyntaxError(`SyntaxError: expected assignment or call${nt && nt.pos !== undefined ? showPos(nt.pos) : ""}`)
}

const parseVarCreate = (tokens, i) => {
    const prefix = tokens[i].value
    const name = expectName(tokens, i + 1, "declaration")
    let k = i + 2
    let value = defaultFor(prefix)
    if (tokens[k] && tokens[k].type === 'SYMBOL' && tokens[k].value === '=') {
        const [v, k2] = parseExpression(tokens, k + 1, 0, {})
        value = v
        k = k2
    }
    return [{ type: 'var-create', prefix, name, value }, k]
}

const defaultFor = (prefix) => {
    switch (prefix) {
        case 'str':
        case 'str8': case 'str16': case 'str24': case 'str32':
        case 'str40': case 'str48': case 'str56': case 'str64':
        case 'char':
        case 'base64':
            return { type: 'STRING', value: '' }
        case 'bool':
            return { type: 'FALSE' }
        case 'list':
        case 'array':
            return { type: 'LIST', items: [] }
        case 'object':
            return { type: 'OBJECT', props: [] }
        default:
            return { type: 'NUMBER', value: '0' }
    }
}

const parseFuncCreate = (tokens, i) => {
    const name = expectName(tokens, i + 1, "func")
    expectSymbol(tokens, i + 2, '(')
    const [params, k4] = parseParams(tokens, i + 3)
    const [body, k5] = parseBlock(tokens, k4)
    return [{ type: 'func-create', name, params, body }, k5]
}

const parseIf = (tokens, i) => {
    const [cond, k] = parseCond(tokens, i + 1)
    const [then, k2] = parseBlock(tokens, k)
    let els = null
    let j = skipNl(tokens, k2)
    if (tokens[j] && tokens[j].type === 'ELSE') {
        j++
        if (tokens[j] && tokens[j].type === 'IF') {
            const [nested, k3] = parseIf(tokens, j)
            els = [nested]
            j = k3
        } else {
            const [b, k3] = parseBlock(tokens, skipNl(tokens, j))
            els = b
            j = k3
        }
    }
    return [{ type: 'if', cond, then: then, else: els }, j]
}

const parseWhile = (tokens, i) => {
    const [cond, k] = parseCond(tokens, i + 1)
    const [body, k2] = parseBlock(tokens, skipNl(tokens, k))
    return [{ type: 'while', cond, body }, k2]
}

const parseRepeat = (tokens, i) => {
    const [times, k] = parseCond(tokens, i + 1)
    const [body, k2] = parseBlock(tokens, skipNl(tokens, k))
    return [{ type: 'repeat', times, body }, k2]
}

const parseSwitch = (tokens, i) => {
    const [value, k] = parseCond(tokens, i + 1)
    let j = k
    while (tokens[j] && tokens[j].type === 'NL') j++
    expectSymbol(tokens, j, '{')
    j++
    const cases = []
    let elseBody = null
    while (true) {
        while (tokens[j] && tokens[j].type === 'NL') j++
        if (tokens[j] && tokens[j].type === 'SYMBOL' && tokens[j].value === '}') { j++; break }
        if (tokens[j] && tokens[j].type === 'ELSE') {
            if (elseBody !== null) {
                throw new SyntaxError(`SyntaxError: duplicate "else" in switch${tokens[j].pos !== undefined ? showPos(tokens[j].pos) : ""}`)
            }
            const [b, k3] = parseBlock(tokens, j + 1)
            elseBody = b
            j = k3
            continue
        }
        if (tokens[j] && tokens[j].type === 'CASE') {
            const [cond, k1] = parseExpression(tokens, j + 1, 0, {})
            let kb = k1
            while (tokens[kb] && tokens[kb].type === 'NL') kb++
            const [b, k2] = parseBlock(tokens, kb)
            cases.push({ cond, body: b })
            j = k2
            continue
        }
        const t = tokens[j]
        throw new SyntaxError(`SyntaxError: expected "case", "else" or "}" in switch${t && t.pos !== undefined ? showPos(t.pos) : ""}`)
    }
    return [{ type: 'switch', value, cases, else: elseBody }, j]
}

const parseFor = (tokens, i) => {
    expectSymbol(tokens, i + 1, '(')
    let k = skipNl(tokens, i + 2)
    const init = []
    while (true) {
        if (k >= tokens.length) throw new SyntaxError(`SyntaxError: expected ";" or ")" in for statement`)
        if (tokens[k] && tokens[k].type === 'SYMBOL' && tokens[k].value === ';') { k++; break }
        const [s, k2] = parseStatement(tokens, k)
        init.push(s)
        k = skipNl(tokens, k2)
        if (tokens[k] && tokens[k].type === 'SYMBOL' && tokens[k].value === ';') { k++; break }
        if (tokens[k] && tokens[k].type === 'SYMBOL' && tokens[k].value === ')') {
            throw new SyntaxError(`SyntaxError: expected ";" in for statement${tokens[k].pos !== undefined ? showPos(tokens[k].pos) : ""}`)
        }
    }
    let cond = null
    k = skipNl(tokens, k)
    if (tokens[k] && tokens[k].type === 'SYMBOL' && tokens[k].value === ';') {
        k++
    } else {
        const [c, k2] = parseExpression(tokens, k, 0, { nlOk: true })
        cond = c
        k = skipNl(tokens, k2)
        expectSymbol(tokens, k, ';')
        k++
    }
    const action = []
    k = skipNl(tokens, k)
    while (true) {
        if (k >= tokens.length) throw new SyntaxError(`SyntaxError: expected ")" in for statement`)
        if (tokens[k] && tokens[k].type === 'SYMBOL' && tokens[k].value === ')') { k++; break }
        const [s, k2] = parseStatement(tokens, k)
        action.push(s)
        k = skipNl(tokens, k2)
        if (tokens[k] && tokens[k].type === 'SYMBOL' && tokens[k].value === ')') { k++; break }
    }
    const [body, k3] = parseBlock(tokens, k)
    return [{ type: 'for', init, cond, body, action }, k3]
}

const parseForeach = (tokens, i) => {
    expectSymbol(tokens, i + 1, '(')
    const it = tokens[skipNl(tokens, i + 2)]
    if (!it || it.type !== 'IDENTIFIER') {
        throw new SyntaxError(`SyntaxError: expected variable name in foreach${it && it.pos !== undefined ? showPos(it.pos) : ""}`)
    }
    if (!syntax.varsNames.test(it.value)) {
        throw new SyntaxError(`NameError: invalid name: "${it.value}"`)
    }
    expectSymbol(tokens, skipNl(tokens, i + 3), ',')
    const [items, k] = parseExpression(tokens, skipNl(tokens, i + 4), 0, { nlOk: true })
    const k2 = skipNl(tokens, k)
    expectSymbol(tokens, k2, ')')
    const [body, k3] = parseBlock(tokens, k2 + 1)
    return [{ type: 'foreach', name: it.value, items, body }, k3]
}

const parseThrow = (tokens, i) => {
    const nt = tokens[i + 1]
    if (!nt || nt.type === 'NL' || (nt.type === 'SYMBOL' && nt.value === '}')) {
        throw new SyntaxError(`SyntaxError: expected a value after "throw"${nt && nt.pos !== undefined ? showPos(nt.pos) : ""}`)
    }
    const [v, k] = parseExpression(tokens, i + 1, 0, {})
    return [{ type: 'throw', value: v }, k]
}

const parseReturn = (tokens, i) => {
    const nt = tokens[i + 1]
    if (!nt || nt.type === 'NL' || (nt.type === 'SYMBOL' && nt.value === '}')) {
        return [{ type: 'return', value: null }, i + 1]
    }
    const [v, k] = parseExpression(tokens, i + 1, 0, { stopBrace: true })
    return [{ type: 'return', value: v }, k]
}

const parseTryCatch = (tokens, i) => {
    const [body, k] = parseBlock(tokens, i + 1)
    const j = skipNl(tokens, k)
    if (!tokens[j] || tokens[j].type !== 'CATCH') {
        throw new SyntaxError(`SyntaxError: expected "catch" after try block${tokens[j] && tokens[j].pos !== undefined ? showPos(tokens[j].pos) : ""}`)
    }
    let n = j + 1
    let catchVar = 'e'
    if (tokens[n] && tokens[n].type === 'IDENTIFIER') {
        catchVar = tokens[n].value
        n++
    }
    const [catchBody, k2] = parseBlock(tokens, n)
    return [{ type: 'try-catch', body, catchVar, catchBody }, k2]
}

const parseEventCreate = (tokens, i) => {
    const name = expectName(tokens, i + 1, "event")
    const [body, k] = parseBlock(tokens, i + 2)
    return [{ type: 'event-create', name, body }, k]
}

const parseSend = (tokens, i) => {
    if (tokens[i + 1] && tokens[i + 1].type === 'SYMBOL' && tokens[i + 1].value === '(') {
        const name = expectName(tokens, i + 2, "send")
        expectSymbol(tokens, i + 3, ')')
        return [{ type: 'send', name }, i + 4]
    }
    const name = expectName(tokens, i + 1, "send")
    return [{ type: 'send', name }, i + 2]
}

const parseImportStmt = (tokens, i) => {
    const moduleName = expectName(tokens, i + 1, syntax.installTitle)
    if (!tokens[i + 2] || tokens[i + 2].type !== 'AS') {
        throw new SyntaxError(`SyntaxError: expected "as" after module name${tokens[i + 2] && tokens[i + 2].pos !== undefined ? showPos(tokens[i + 2].pos) : ""}`)
    }
    const alias = expectName(tokens, i + 3, syntax.asTitle)
    return [{ type: 'import', module: moduleName, as: alias }, i + 4]
}

const parseImportFrom = (tokens, i) => {
    let key = null
    let j = i + 1
    if (tokens[j] && tokens[j].type === 'FROM') {
        key = 'default'
        j++
    } else {
        key = expectName(tokens, j, syntax.importTitle)
        j++
        if (!tokens[j] || tokens[j].type !== 'FROM') {
            throw new SyntaxError(`SyntaxError: expected "from" after import name${tokens[j] && tokens[j].pos !== undefined ? showPos(tokens[j].pos) : ""}`)
        }
        j++
    }
    const mod = tokens[j]
    if (!mod || mod.type !== 'STRING') {
        throw new SyntaxError(`SyntaxError: expected module name in quotes after "from"${mod && mod.pos !== undefined ? showPos(mod.pos) : ""}`)
    }
    if (!tokens[j + 1] || tokens[j + 1].type !== 'AS') {
        throw new SyntaxError(`SyntaxError: expected "as" after module name${tokens[j + 1] && tokens[j + 1].pos !== undefined ? showPos(tokens[j + 1].pos) : ""}`)
    }
    const alias = expectName(tokens, j + 2, syntax.asTitle)
    return [{ type: 'import-from', key, module: mod.value, as: alias }, j + 3]
}

const parseClassStmt = (tokens, i) => {
    const name = expectName(tokens, i + 1, "class")
    expectSymbol(tokens, i + 2, '{')
    const methods = []
    const privateFields = []
    let k = i + 3
    while (true) {
        if (k >= tokens.length) {
            throw new SyntaxError(`SyntaxError: expected "}" to close class ${name}`)
        }
        const t = tokens[k]
        if (t.type === 'NL') { k++; continue }
        if (t.type === 'SYMBOL' && t.value === '}') {
            k++
            break
        }
        if (t.type === 'PRIVATE_NAME') {
            const fname = t.value
            if (!syntax.varsNames.test(fname)) {
                throw new SyntaxError(`NameError: invalid private field name: "${fname}"`)
            }
            if (privateFields.some(f => f.name === fname)) {
                throw new SyntaxError(`SyntaxError: private field "#${fname}" is already declared in class ${name}${t.pos !== undefined ? showPos(t.pos) : ""}`)
            }
            k++
            let init = null
            if (tokens[k] && tokens[k].type === 'SYMBOL' && tokens[k].value === '=') {
                const [v, k2] = parseExpression(tokens, k + 1, 0, {})
                init = v
                k = k2
            }
            privateFields.push({ name: fname, init: init })
            continue
        }
        if (t.type === 'IDENTIFIER' && tokens[k + 1] && tokens[k + 1].type === 'SYMBOL' && tokens[k + 1].value === '(') {
            const isCtor = t.value === 'constructor'
            const [params, k2] = parseParams(tokens, k + 2)
            const [body, k3] = parseBlock(tokens, k2)
            methods.push({ name: t.value, params, body, isCtor })
            k = k3
            continue
        }
        throw new SyntaxError(`SyntaxError: unexpected token in class body: ${t.type}${t.value !== undefined ? ` "${t.value}"` : ""}${t.pos !== undefined ? showPos(t.pos) : ""}`)
    }
    return [{ type: 'class-create', name, methods, privateFields }, k]
}

export const parseTokens = (tokens) => {
    const [stmts, k] = parseStatements(tokens, 0, [])
    if (k < tokens.length) {
        const t = tokens[k]
        throw new SyntaxError(`SyntaxError: unexpected token: ${t.type}${t.value !== undefined ? ` "${t.value}"` : ""}${t.pos !== undefined ? showPos(t.pos) : ""}`)
    }
    return stmts
}

export default (code) => parseTokens(tokenize(code))