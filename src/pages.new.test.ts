// @vitest-environment happy-dom
import { describe } from "vitest";
import { opens, PAGES } from "./test/pages";

describe("every page opens for a new student", () => opens(PAGES));
