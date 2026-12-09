import { z } from 'zod'

export const productMetafieldSchema = z.object({
  name: z.string().trim().min(1).max(80),
  value: z.string().trim().min(1).max(500),
}).strict()

export const productMetafieldsSchema = z.array(productMetafieldSchema).max(20).superRefine((fields, context) => {
  const names = new Set<string>()
  fields.forEach((field, index) => {
    const name = field.name.toLocaleLowerCase('vi')
    if (names.has(name)) {
      context.addIssue({ code: 'custom', path: [index, 'name'], message: 'Tên trường không được trùng nhau.' })
    }
    names.add(name)
  })
})

export type ProductMetafield = z.infer<typeof productMetafieldSchema>
