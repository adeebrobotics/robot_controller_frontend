describe('Motion Control API Tests', () => {
  let apiObjects;

  before(() => {
    cy.fixture('api_objects.json').then((objects) => {
      apiObjects = objects;
    });
  });

  // beforeEach(() => {
  //   // Ensure we're in operational mode before each test
  //   cy.robotApi('POST', '/req_op')
  //     .then((response) => {
  //       expect(response.status).to.eq(200)
  //       // Wait for operation mode change to complete
  //       cy.robotApi('GET', '/req_op')
  //         .then((completion) => {
  //           expect(completion.status).to.eq(200)
  //           expect(completion.body.completed).to.be.true
  //         })
  //     })
  // })

  describe('Axis Control Tests', () => {
    it('should control servo on/off', () => {
      // Turn servo on
      cy.robotApi('POST', '/axis_servo_on', apiObjects.AxisData)
        .then((response) => {
          expect(response.status).to.eq(200)
          // Check completion
          cy.robotApi('GET', '/axis_servo_on')
            .then((completion) => {
              expect(completion.status).to.eq(200)
              expect(completion.body).to.deep.equal(apiObjects.CmdRspRslt)
            })
        })

      // Turn servo off
      cy.robotApi('POST', '/axis_servo_off', apiObjects.AxisData)
        .then((response) => {
          expect(response.status).to.eq(200)
          // Check completion
          cy.robotApi('GET', '/axis_servo_off')
            .then((completion) => {
              expect(completion.status).to.eq(200)
              expect(completion.body).to.deep.equal(apiObjects.CmdRspRslt)
            })
        })
    })

    it('should control position movement', () => {
      cy.robotApi('POST', '/axis_move_pos_def', apiObjects.AxisMovePosDefData)
        .then((response) => {
          expect(response.status).to.eq(200)
          // Check completion
          cy.robotApi('GET', '/axis_move_pos_def')
            .then((completion) => {
              expect(completion.status).to.eq(200)
              expect(completion.body).to.deep.equal(apiObjects.CmdRspRslt)
            })
        })
    })

    it('should control velocity movement', () => {
      cy.robotApi('POST', '/axis_move_vel_def', apiObjects.AxisMoveVelDefData)
        .then((response) => {
          expect(response.status).to.eq(200)
          // Check completion
          cy.robotApi('GET', '/axis_move_vel_def')
            .then((completion) => {
              expect(completion.status).to.eq(200)
              expect(completion.body).to.deep.equal(apiObjects.CmdRspRslt)
            })
        })
    })
  })

  describe('Group Control Tests', () => {
    it('should control group servo on/off', () => {
      // Turn group servo on
      cy.robotApi('POST', '/group_servo_on', apiObjects.GroupData)
        .then((response) => {
          expect(response.status).to.eq(200)
          // Check completion
          cy.robotApi('GET', '/group_servo_on')
            .then((completion) => {
              expect(completion.status).to.eq(200)
              expect(completion.body).to.deep.equal(apiObjects.CmdRspRslt)
            })
        })

      // Turn group servo off
      cy.robotApi('POST', '/group_servo_off', apiObjects.GroupData)
        .then((response) => {
          expect(response.status).to.eq(200)
          // Check completion
          cy.robotApi('GET', '/group_servo_off')
            .then((completion) => {
              expect(completion.status).to.eq(200)
              expect(completion.body).to.deep.equal(apiObjects.CmdRspRslt)
            })
        })
    })

    it('should control group position movement', () => {
      cy.robotApi('POST', '/group_move_pos_def', apiObjects.GroupMovePosDefData)
        .then((response) => {
          expect(response.status).to.eq(200)
          // Check completion
          cy.robotApi('GET', '/group_move_pos_def')
            .then((completion) => {
              expect(completion.status).to.eq(200)
              expect(completion.body).to.deep.equal(apiObjects.CmdRspRslt)
            })
        })
    })

    it('should wait for group motion completion', () => {
      cy.robotApi('POST', '/group_wait_motion_done', apiObjects.GroupData)
        .then((response) => {
          expect(response.status).to.eq(200)
          // Check completion
          cy.robotApi('GET', '/group_wait_motion_done')
            .then((completion) => {
              expect(completion.status).to.eq(200)
              expect(completion.body).to.deep.equal(apiObjects.CmdRspRslt)
            })
        })
    })
  })

  describe('Conveyor Operation Tests', () => {
    it('should set conveyor speed', () => {
      cy.robotApi('POST', '/set_conv_spd', apiObjects.ConvSpdData)
        .then((response) => {
          expect(response.status).to.eq(200)
          // Check completion
          cy.robotApi('GET', '/set_conv_spd')
            .then((completion) => {
              expect(completion.status).to.eq(200)
              expect(completion.body).to.deep.equal(apiObjects.CmdRspRslt)
            })
        })
    })

    it('should control conveyor intercept operation', () => {
      cy.robotApi('POST', '/group_conv_intercept_def', apiObjects.GroupConvInterceptDefData)
        .then((response) => {
          expect(response.status).to.eq(200)
          // Check completion
          cy.robotApi('GET', '/group_conv_intercept_def')
            .then((completion) => {
              expect(completion.status).to.eq(200)
              expect(completion.body).to.deep.equal(apiObjects.CmdRspRslt)
            })
        })
    })

    it('should control conveyor tracking operations', () => {
      // Test descend
      cy.robotApi('POST', '/group_conv_descend_def', apiObjects.GroupConvDefData)
        .then((response) => {
          expect(response.status).to.eq(200)
          cy.robotApi('GET', '/group_conv_descend_def')
            .then((completion) => {
              expect(completion.status).to.eq(200)
              expect(completion.body).to.deep.equal(apiObjects.CmdRspRslt)
            })
        })

      // Test tracking
      cy.robotApi('POST', '/group_conv_track_def', apiObjects.GroupConvDefData)
        .then((response) => {
          expect(response.status).to.eq(200)
          cy.robotApi('GET', '/group_conv_track_def')
            .then((completion) => {
              expect(completion.status).to.eq(200)
              expect(completion.body).to.deep.equal(apiObjects.CmdRspRslt)
            })
        })

      // Test ascend
      cy.robotApi('POST', '/group_conv_ascend_def', apiObjects.GroupConvDefData)
        .then((response) => {
          expect(response.status).to.eq(200)
          cy.robotApi('GET', '/group_conv_ascend_def')
            .then((completion) => {
              expect(completion.status).to.eq(200)
              expect(completion.body).to.deep.equal(apiObjects.CmdRspRslt)
            })
        })
    })
  })
})
