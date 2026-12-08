const chars = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ-_.~';
const BASE = chars.length;
const MAX = BASE * BASE - 1;

function encode(num) {
  try {
    if (typeof num !== 'number') return "00";
    if (isNaN(num)) return "00";
    if (num < 0) num = 0;
    if (num > MAX) num = MAX;
    let a = Math.floor(num / BASE);
    let b = num % BASE;
    return (a < BASE ? chars[a] : 'Z') + chars[b];
  } catch (e) {
    return "00";
  }
}

function decode(str) {
  try {
    if (typeof str !== 'string') return 0;
    if (str.length !== 2) return 0;
    let a = chars.indexOf(str[0]);
    let b = chars.indexOf(str[1]);
    if (a === -1 || b === -1) return 0;
    return a * BASE + b;
  } catch (e) {
    return 0;
  }
}

const tests = [
  () => encode(null) === "00",
  () => encode(undefined) === "00",
  () => encode([]) === "00",
  () => encode(-101010) === "00",
  () => encode(0) === "00",
  () => encode(1) === "01",
  () => encode(10) === "0a",
  () => encode(35) === "0z",
  () => decode(encode(0)) === 0,
  () => decode(encode(1)) === 1,
  () => decode(encode(10)) === 10,
  () => decode(encode(35)) === 35,
  () => decode(encode(36)) === 36,
  () => decode(encode(52)) === 52,
  () => decode(encode(520)) === 520,
  () => decode(encode(1000)) === 1000,
  () => decode(encode(66 * 66)) === 66 * 66 - 1,
  () => decode(encode(66 * 66 + 100000)) === 66 * 66 - 1,
];

function runTests() {
  for (let i = 0; i < tests.length; i++) {
    if (!tests[i]()) {
      console.error(`Test at index ${i} failed`);
      return
    }
  }
  console.log("All tests passed!");
}