# TypeScript WAVE Parser

A TypeScript parser for WAVE (WebAssembly Value Encoding) format that translates WIT types into plain JavaScript objects.

## Overview

WAVE is a text-based format for encoding WebAssembly values, used by systems like [Golem](https://golem.cloud) for representing complex data structures in a human-readable way. This parser converts WAVE strings into native JavaScript objects following the [JSON-WAVE mapping specification](https://learn.golem.cloud/json-wave-mapping).

## Features

- ✅ **Complete WIT Type Support**: Handles all WebAssembly Interface Types
- ✅ **Primitive Types**: `bool`, `u8`-`u64`, `s8`-`s64`, `f32`, `f64`, `char`, `string`
- ✅ **Composite Types**: `tuple`, `list`, `option`, `result`, `record`, `variant`, `enum`, `flags`
- ✅ **Nested Structures**: Deep nesting of complex types
- ✅ **Error Handling**: Comprehensive validation and error reporting
- ✅ **Unicode Support**: Proper handling of UTF-8 characters
- ✅ **Test Coverage**: Extensive test suite with 24 test cases

## Installation

```bash
bun install
```

## Usage

```typescript
import { parseWave } from "./wave-parser";

// Primitive types
parseWave("true"); // true
parseWave("42"); // 42
parseWave("3.14"); // 3.14
parseWave('"hello"'); // "hello"
parseWave("'a'"); // 97 (UTF-8 code point)

// Lists and tuples
parseWave("[1, 2, 3]"); // [1, 2, 3]
parseWave("(1234, \"hello\", 'g')"); // [1234, "hello", 103]

// Records
parseWave('{ name: "Alice", age: 30 }'); // { name: "Alice", age: 30 }

// Options
parseWave("some(42)"); // 42
parseWave("none"); // null

// Results
parseWave('ok("success")'); // { ok: "success" }
parseWave('err("failed")'); // { err: "failed" }

// Variants
parseWave("success(42)"); // { success: 42 }
parseWave('error("msg")'); // { error: "msg" }

// Enums
parseWave("medium"); // "medium"

// Flags
parseWave("{read, write}"); // ["read", "write"]

// Complex nested structures
parseWave(`{
  users: [
    { name: "Alice", permissions: {read, write} },
    { name: "Bob", permissions: {read} }
  ],
  status: ok("active"),
  metadata: some({ version: 1, created: "2023-01-01" })
}`);
```

## Type Mappings

| WIT Type                   | WAVE Example        | JavaScript Result   |
| -------------------------- | ------------------- | ------------------- |
| `bool`                     | `true`              | `true`              |
| `u32`                      | `42`                | `42`                |
| `f64`                      | `3.14`              | `3.14`              |
| `string`                   | `"hello"`           | `"hello"`           |
| `char`                     | `'a'`               | `97`                |
| `list<u32>`                | `[1, 2, 3]`         | `[1, 2, 3]`         |
| `tuple<u32, string>`       | `(42, "hi")`        | `[42, "hi"]`        |
| `option<string>`           | `some("value")`     | `"value"`           |
| `option<string>`           | `none`              | `null`              |
| `result<string, string>`   | `ok("success")`     | `{ ok: "success" }` |
| `result<string, string>`   | `err("failed")`     | `{ err: "failed" }` |
| `record { name: string }`  | `{ name: "Alice" }` | `{ name: "Alice" }` |
| `variant { success(u32) }` | `success(42)`       | `{ success: 42 }`   |
| `enum { low, high }`       | `high`              | `"high"`            |
| `flags { read, write }`    | `{read, write}`     | `["read", "write"]` |

## Testing

Run the comprehensive test suite:

```bash
bun test
```

The test suite includes:

- **Primitive Types**: All basic WIT types
- **Composite Types**: Complex nested structures
- **Edge Cases**: Empty values, whitespace handling
- **Error Handling**: Invalid input validation
- **Unicode Support**: Multi-byte character handling
- **Nested Structures**: Deep nesting scenarios

## Error Handling

The parser provides detailed error messages for invalid input:

```typescript
parseWave(""); // Error: Empty input
parseWave("123invalid"); // Error: Invalid number format
parseWave("[1, 2,"); // Error: Incomplete list
parseWave("@invalid"); // Error: Unexpected character '@'
```

## Implementation Notes

- **Context-Sensitive Parsing**: The parser handles ambiguous cases (like empty `{}`) contextually
- **Unicode Support**: Proper handling of multi-byte UTF-8 characters in strings and chars
- **Memory Efficient**: Single-pass parsing with minimal memory allocation
- **Standards Compliant**: Follows the official WAVE specification and JSON-WAVE mapping

## Contributing

1. Add test cases for new functionality
2. Ensure all tests pass: `bun test`
3. Follow the existing code style and patterns
4. Update documentation for API changes

## License

This project is part of the Golem ecosystem. See the main repository for license information.

## Related

- [Golem Cloud Documentation](https://learn.golem.cloud/)
- [JSON-WAVE Mapping Specification](https://learn.golem.cloud/json-wave-mapping)
- [WAVE Format Reference](https://github.com/bytecodealliance/wasm-tools/tree/main/crates/wasm-wave)
