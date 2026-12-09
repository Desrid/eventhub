import { adapterOas } from '@kubb/adapter-oas'
import { pluginClient } from '@kubb/plugin-client'
import { pluginFaker } from '@kubb/plugin-faker'
import { pluginTs } from '@kubb/plugin-ts'
import { pluginZod } from '@kubb/plugin-zod'
import { defineConfig } from 'kubb/config'
export default defineConfig({
  input: './bundled.yaml',
  output: { barrel: false, clean: true, path: './codegen' },
  adapter: adapterOas({
    dateType: 'string',
    emptySchemaType: 'unknown',
    integerType: 'number',
    unknownType: 'unknown',
    validate: false,
  }),
  plugins: [
    pluginTs({ enum: { type: 'asConst' }, output: { barrel: { type: 'named' }, path: 'types' } }),
    pluginZod({ output: { barrel: { type: 'named' }, path: 'schemas' } }),
    pluginClient({
      importPath: '../../client',
      output: { barrel: { type: 'named' }, path: 'clients' },
      throwOnErrorDefault: true,
      validator: { response: 'zod' },
    }),
    pluginFaker({ output: { barrel: { type: 'named' }, path: 'faker' }, typeMode: 'schema' }),
  ],
})
