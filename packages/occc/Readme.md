# OCCC Computation Library - Refactored

This library computes the Overall Concordance Correlation Coefficient (OCCC) with confidence intervals using both asymptotic methods and bootstrap techniques.

## 📁 Project Structure

```
.
├── bootstrap
│   ├── bca_bootstrap.ts                # Bias Corrected Accelerated Bootstrap CI
│   └── percentile_bootstrap.ts         # Percentile Bootstrap CI computation
├── compute_occc.ts                     # Main API function
├── example_compute_occc.ts             # Example file
├── jstat.d.ts                          # jStat type declaration
├── occc
│   ├── multiple_reviewers_occc.ts      # OCCC computation for multiple reviewers
│   └── two_reviewers_occc.ts           # OCCC computation for two reviewers
├── package.json                        # Dependencies and scripts
├── Readme.md                           # Readme file
├── testing
│   ├── compute_occc.test.ts            # Comprehensive test suite
│   └── real_data.test.ts               # Test suite with real datasets
├── tsconfig.json
├── types
│   └── types.ts                        # Shared type definitions
└── vitest.config.ts                    # Test configuration
```

## Testing
### 3. Comprehensive Test Suite


## 🧪 Testing Approach

### Test Suite

- 40+ test cases covering all functionality
- Reproducibility tests with fixed seeds
- Tolerance-based checks for bootstrap CIs
- Error handling tests
- Edge case coverage

### Testing Bootstrap Confidence Intervals

Bootstrap CIs have inherent randomness due to resampling. Our testing strategy:

#### 1. **Reproducibility Tests**
With fixed seeds, results should be exactly identical:
```typescript
const result1 = computeOCCC(data, 0.95, 'yes', 'bca', 1001, 2000);
const result2 = computeOCCC(data, 0.95, 'yes', 'bca', 1001, 2000);
expect(result1.boot_ci_lower).toBe(result2.boot_ci_lower);
```

#### 2. **Range Validation**
Bootstrap CIs should contain (or be very close to) the point estimate:
```typescript
// Allow small tolerance for edge cases
expect(result.boot_ci_lower).toBeLessThanOrEqual(result.point_estimate + 0.01);
expect(result.boot_ci_upper).toBeGreaterThanOrEqual(result.point_estimate - 0.01);
```

#### 3. **Bounds Checking**
OCCC values must be in [0, 1]:
```typescript
expect(result.boot_ci_lower).toBeGreaterThanOrEqual(0);
expect(result.boot_ci_upper).toBeLessThanOrEqual(1);
```

#### 4. **CI Width Validation**
Confidence intervals should have reasonable widths:
```typescript
const width = result.boot_ci_upper - result.boot_ci_lower;
expect(width).toBeGreaterThan(0);
expect(width).toBeLessThan(0.5); // Adjust based on expected variance
```

#### 5. **Cross-Seed Tolerance**
Different seeds produce different bootstrap samples, but results should be similar:
```typescript
const result1 = computeOCCC(data, 0.95, 'yes', 'bca', 1001, 2000);
const result2 = computeOCCC(data, 0.95, 'yes', 'bca', 9999, 2000);

// Point estimates should be identical
expect(result1.point_estimate).toBe(result2.point_estimate);

// Bootstrap CIs should be close (within tolerance)
const diff_lower = Math.abs(result1.boot_ci_lower! - result2.boot_ci_lower!);
expect(diff_lower).toBeLessThan(0.1); // 10% tolerance
```

## 📦 Installation

```bash
npm install
```

## 🚀 Running Tests

```bash
# Run tests in watch mode
npm test

# Run tests once
npm run test:run

# Run tests with UI
npm run test:ui

# Run tests with coverage
npm run test:coverage
```

## 💻 Usage Example

```typescript
import { computeOCCC } from './compute_occc';

const data = {
    candidates: [
        { candidateId: "c1", scores: [5.2, 5.5] },
        { candidateId: "c2", scores: [6.1, 6.3] },
        // ... more candidates
    ]
};

// Default: 95% CI, BCa bootstrap
const result = computeOCCC(data);

// Custom parameters
const customResult = computeOCCC(
    data,
    0.99,           // 99% confidence level
    'yes',          // compute bootstrap CI
    'bca',          // use BCa bootstrap
    1001,           // random seed
    2000            // bootstrap samples
);

console.log('OCCC:', customResult.point_estimate);
console.log('Bootstrap CI:', [customResult.boot_ci_lower, customResult.boot_ci_upper]);
console.log('Asymptotic CI:', [customResult.asymp_ci_lower, customResult.asymp_ci_upper]);
```

## 🧪 Test Coverage

The test suite includes:

### Two Reviewers
- ✅ Point estimate validation
- ✅ Asymptotic CI computation
- ✅ BCa bootstrap CI
- ✅ Percentile bootstrap CI
- ✅ Reproducibility with fixed seeds
- ✅ Shorthand parameters ('y', 'b', 'p', 'n')

### Three+ Reviewers
- ✅ Point estimate validation
- ✅ Bootstrap CI (required for 3+ reviewers)
- ✅ No asymptotic CI available
- ✅ Auto-bootstrap even with bootCI='no'

### Edge Cases
- ✅ Missing data handling (NaN, null, undefined)
- ✅ Different confidence levels (90%, 95%, 99%)
- ✅ Default parameters
- ✅ Error handling for invalid inputs

### Quality Checks
- ✅ CI ordering (lower < point < upper)
- ✅ CI bounds (0 ≤ CI ≤ 1)
- ✅ High vs moderate agreement comparison
- ✅ Seed-based reproducibility

## 📊 Testing Bootstrap Variability

Bootstrap methods introduce randomness even with fixed seeds. Here's how we handle it:

| Test Type | Approach | Example |
|-----------|----------|---------|
| **Exact Reproducibility** | Same seed → identical results | `seed=1001` twice should match exactly |
| **Range Validation** | CI should contain point estimate | `lower ≤ estimate ≤ upper` (±tolerance) |
| **Cross-Seed Tolerance** | Different seeds → similar results | Difference should be < 0.1 |
| **Bounds Checking** | Valid OCCC range | All values in [0, 1] |
| **Width Validation** | Reasonable CI width | Width should be positive and < 0.5 |

## 🎯 Why These Testing Strategies?

1. **Fixed Seeds for Reproducibility**: Ensures CI/CD pipelines produce consistent results
2. **Tolerance Ranges**: Accounts for numerical precision and bootstrap edge cases
3. **Cross-Seed Comparison**: Validates bootstrap stability across different random samples
4. **Comprehensive Coverage**: Tests happy paths, edge cases, and error conditions

## 📝 Notes

- Bootstrap CIs may occasionally not contain the point estimate due to bias correction (BCa method)
- For production, use at least 2000 bootstrap samples for stable CIs
- The BCa method generally provides better coverage than percentile bootstrap

## 🔧 TypeScript Configuration

Ensure your `tsconfig.json` includes:

```json
{
  "compilerOptions": {
    "target": "ES2020",
    "module": "ESNext",
    "moduleResolution": "bundler",
    "allowImportingTsExtensions": true,
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true
  }
}
```

## 📚 References

- Lin, L. I. (1989). A concordance correlation coefficient to evaluate reproducibility. *Biometrics*, 45(1), 255-268.
- Efron, B., & Tibshirani, R. J. (1994). *An Introduction to the Bootstrap*. CRC press.
- Barnhart, H. X., et al. (2002). Overall concordance correlation coefficient for evaluating agreement among multiple observers. *Biometrics*, 58(4), 1020-1027.