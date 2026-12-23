/**
 * Type declarations for jstat
 * jstat is a JavaScript statistical library
 */

declare module 'jstat' {
    interface JStatStatic {
        /**
         * Normal distribution functions
         */
        normal: {
            /**
             * Inverse cumulative distribution function (quantile function)
             * @param p - Probability value between 0 and 1
             * @param mean - Mean of the distribution (default: 0)
             * @param std - Standard deviation of the distribution (default: 1)
             * @returns The quantile value
             */
            inv(p: number, mean: number, std: number): number;

            /**
             * Cumulative distribution function
             * @param x - The value to evaluate
             * @param mean - Mean of the distribution (default: 0)
             * @param std - Standard deviation of the distribution (default: 1)
             * @returns The cumulative probability
             */
            cdf(x: number, mean: number, std: number): number;

            /**
             * Probability density function
             * @param x - The value to evaluate
             * @param mean - Mean of the distribution (default: 0)
             * @param std - Standard deviation of the distribution (default: 1)
             * @returns The probability density
             */
            pdf(x: number, mean: number, std: number): number;
        };
    }
    const jstat: JStatStatic;
    export default jstat;
}