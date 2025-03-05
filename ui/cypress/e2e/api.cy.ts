describe('Robot Controller API Tests', () => {
  // Remove unnecessary beforeEach since we're making real API calls

  it('should get software version', () => {
    // Make the API call using our custom command
    cy.robotApi('GET', '/get_sw_release_version')
      .then((response) => {
        // Verify the response status
        expect(response.status).to.eq(200)
        
        // Verify the response format
        expect(response.body).to.be.a('string')
        
        // Verify the version follows semantic versioning (x.y.z)
        expect(response.body).to.match(/^\d+\.\d+\.\d+$/)
        
        // Log the version for debugging
        cy.log(`Software version: ${response.body}`)
      })
  })

  describe('Configuration Tests', () => {
    it('should get configuration', () => {
      cy.robotApi('GET', '/get_config')
        .then((response) => {
          expect(response.status).to.eq(200)
          expect(response.body).to.be.an('object')
          
          // Verify essential configuration properties
          expect(response.body).to.have.property('axes')
          expect(response.body.axes).to.be.an('array')
          // TODO: Do we need to test more properties?
          cy.log('Configuration retrieved successfully')
        })
    })

    it('should set configuration', () => {
      // First get the current config
      cy.robotApi('GET', '/get_config')
        .then((getResponse) => {
          const currentConfig = getResponse.body
          
          // Send the same config back (this verifies we can set without changes)
          cy.robotApi('POST', '/set_config', currentConfig)
            .then((setResponse) => {
              expect(setResponse.status).to.eq(200)
              expect(setResponse.body).to.eq('set config')
              cy.log('Configuration set successfully')
            })
        })
    })
  })

  describe('Network and Initialization Tests', () => {
    it('should initialize network', () => {
      // Start network initialization
      cy.robotApi('POST', '/init_network')
        .then((response) => {
          expect(response.status).to.eq(200)
          
          // Poll the completion endpoint until done or timeout
          const checkCompletion = () => {
            cy.robotApi('GET', '/init_network')
              .then((completionResponse) => {
                expect(completionResponse.status).to.eq(200)
                if (completionResponse.body.done) {
                  cy.log('Network initialization completed')
                } else {
                  // Retry after a short delay
                  cy.wait(1000)
                  checkCompletion()
                }
              })
          }
          
          checkCompletion()
        })
    })

    it('should initialize axes', () => {
      // Start axes initialization
      cy.robotApi('POST', '/init_axes')
        .then((response) => {
          expect(response.status).to.eq(200)
          
          // Poll the completion endpoint until done or timeout
          const checkCompletion = () => {
            cy.robotApi('GET', '/init_axes')
              .then((completionResponse) => {
                expect(completionResponse.status).to.eq(200)
                if (completionResponse.body.done) {
                  cy.log('Axes initialization completed')
                } else {
                  // Retry after a short delay
                  cy.wait(1000)
                  checkCompletion()
                }
              })
          }
          
          checkCompletion()
        })
    })

    it('should handle operation mode transitions', () => {
      // Test pre-operational mode
      cy.robotApi('POST', '/req_preop')
        .then((response) => {
          expect(response.status).to.eq(200)
          
          // Check pre-op completion
          cy.robotApi('GET', '/req_preop')
            .then((completionResponse) => {
              expect(completionResponse.status).to.eq(200)
              expect(completionResponse.body).to.have.property('done')
            })
        })

      // Test operational mode
      cy.robotApi('POST', '/req_op')
        .then((response) => {
          expect(response.status).to.eq(200)
          
          // Check op completion
          cy.robotApi('GET', '/req_op')
            .then((completionResponse) => {
              expect(completionResponse.status).to.eq(200)
              expect(completionResponse.body).to.have.property('done')
            })
        })
    })

    it('should get number of slaves', () => {
      cy.robotApi('POST', '/get_number_of_slaves')
        .then((response) => {
          expect(response.status).to.eq(200)
          
          // Poll for completion and verify slave count
          cy.robotApi('GET', '/get_number_of_slaves')
            .then((completionResponse) => {
              expect(completionResponse.status).to.eq(200)
              expect(completionResponse.body).to.have.property('num_slaves')
              expect(completionResponse.body.num_slaves).to.be.a('number')
              cy.log(`Number of slaves: ${completionResponse.body.num_slaves}`)
            })
        })
    })
  })

})
