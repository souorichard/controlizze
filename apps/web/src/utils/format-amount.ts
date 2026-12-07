const amountFormatOptions = {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
}

const decimalFormatter = new Intl.NumberFormat('pt-BR', amountFormatOptions)
const brlFormatter = new Intl.NumberFormat('pt-BR', {
  ...amountFormatOptions,
  style: 'currency',
  currency: 'BRL',
})

export function formatAmount(amount = 0, hasCurrency = false) {
  return (hasCurrency ? brlFormatter : decimalFormatter).format(amount)
}
