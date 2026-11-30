# frozen_string_literal: true

require "rouge"

module Rouge
  module Lexers
    class CEL < RegexLexer
      title "CEL"
      desc "Common Expression Language (https://cel.dev)"
      tag "cel"
      filenames "*.cel"

      KEYWORDS = %w[in].freeze
      CONSTANTS = %w[true false null].freeze
      BUILTINS = %w[
        has all exists exists_one map filter
        size matches startsWith endsWith contains
        int uint double string bytes bool type dyn
        duration timestamp
      ].freeze

      state :root do
        rule %r{\s+}, Text::Whitespace
        rule %r{//[^\n]*}, Comment::Single

        # Triple-quoted strings / bytes (raw and standard)
        rule %r{[rRbB]{1,2}"""[\s\S]*?"""}, Str::Double
        rule %r{[rRbB]{1,2}'''[\s\S]*?'''}, Str::Single
        rule %r{"""(?:\\.|[^\\])*?"""}m, Str::Double
        rule %r{'''(?:\\.|[^\\])*?'''}m, Str::Single

        # Single-line raw strings / bytes
        rule %r{[rRbB]{1,2}"[^"\n]*"}, Str::Double
        rule %r{[rRbB]{1,2}'[^'\n]*'}, Str::Single

        # Single-line strings with escapes
        rule %r{"(?:\\.|[^"\\\n])*"}, Str::Double
        rule %r{'(?:\\.|[^'\\\n])*'}, Str::Single

        # Numbers (hex, float, uint, int)
        rule %r{0[xX][0-9a-fA-F]+[uU]?}, Num::Hex
        rule %r{\d+\.\d+(?:[eE][+-]?\d+)?|\d+[eE][+-]?\d+}, Num::Float
        rule %r{\d+[uU]}, Num::Integer
        rule %r{\d+}, Num::Integer

        # Operators & punctuation
        rule %r{&&|\|\||==|!=|<=|>=|[<>+\-*/%!?:]}, Operator
        rule %r{[()\[\]{},]}, Punctuation

        # Member access and method calls
        rule %r{(\.)([a-zA-Z_][a-zA-Z0-9_]*)(\s*)(?=\()} do
          groups Punctuation, Name::Function, Text::Whitespace
        end
        rule %r{\.}, Punctuation

        # Identifiers, keywords, constants, builtins
        rule %r{[a-zA-Z_][a-zA-Z0-9_]*} do |m|
          word = m[0]
          if KEYWORDS.include?(word)
            token Keyword
          elsif CONSTANTS.include?(word)
            token Keyword::Constant
          elsif BUILTINS.include?(word)
            token Name::Builtin
          else
            token Name
          end
        end
      end
    end
  end
end
