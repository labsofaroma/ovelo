import { expect, test } from "vitest";
import {
  issuerTicker,
  yahooFallbackSymbol,
  yahooProviderSymbol,
} from "./yahoo-symbol";

test("maps issuer tickers onto the Yahoo symbol for that exchange", () => {
  expect(yahooProviderSymbol("NVDA")).toBe("NVDA");
  expect(yahooProviderSymbol("BRK.B")).toBe("BRK-B");
  expect(yahooProviderSymbol("2513", "XHKG")).toBe("2513.HK");
  expect(yahooProviderSymbol("700", "XHKG")).toBe("0700.HK");
  expect(yahooProviderSymbol("7203", "XTKS")).toBe("7203.T");
  expect(yahooProviderSymbol("5930", "XKRX")).toBe("005930.KS");
  expect(yahooProviderSymbol("BWYL", "XLON")).toBe("BWY.L");
  expect(yahooProviderSymbol("4GLDD", "XETR")).toBe("4GLD.DE");
  expect(yahooProviderSymbol("SGOP", "XPAR")).toBe("SGO.PA");
  expect(yahooProviderSymbol("HEIAA", "XAMS")).toBe("HEIA.AS");
  expect(yahooProviderSymbol("2513", "XNAS")).toBe("2513");
  expect(issuerTicker("XETR:SHLD", "XETR")).toBe("SHLD");
  expect(yahooProviderSymbol("XETR:SHLD", "XETR")).toBe("SHL.DE");
  expect(yahooProviderSymbol("MTAA:GM", "MTAA")).toBe("G.MI");
  expect(yahooFallbackSymbol("BT.Ax", "XLON")).toBe("BT-A.L");
  expect(yahooFallbackSymbol("NDA.FIx", "XHEL")).toBe("NDA-FI.HE");
  expect(yahooFallbackSymbol("NVDAx", "XNAS")).toBe(null);
});
