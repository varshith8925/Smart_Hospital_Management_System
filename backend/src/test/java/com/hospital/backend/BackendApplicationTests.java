package com.hospital.backend;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;

class BackendApplicationTests {

	@Test
	void applicationEntryPointIsPresent() {
		assertDoesNotThrow(() -> Class.forName("com.hospital.backend.BackendApplication"));
	}

}
