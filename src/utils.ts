// import { sign } from 'jsonwebtoken';
export const calculateDiscountedPrice = (
    price: number,
    discountPercentage: number,
): number => {
    if (discountPercentage < 0 || discountPercentage > 100) {
        throw new Error('Discount percentage must be between 0 and 100.')
    }
    const discountAmount = (price * discountPercentage) / 100
    return price - discountAmount
}

// export const generateRefreshToken = (): string => {
//     sign("")
// }
