package Test2::Tools::FastCheck::Precondition;

use v5.36;

# Ported from src/check/precondition/{Pre,PreconditionFailure}.ts

use Exporter 'import';
use Scalar::Util qw(blessed);

our @EXPORT_OK = qw(pre is_precondition_failure);

sub new ($class, $interrupt_execution = !!0) {
    return bless { interrupt_execution => $interrupt_execution }, $class;
}

sub interrupt_execution ($self) { $self->{interrupt_execution} }

sub is_precondition_failure ($error) { blessed($error) && $error->isa(__PACKAGE__) }

# Abandon the current run without failing it when the condition is not fulfilled
sub pre ($condition) {
    die __PACKAGE__->new unless $condition;
    return;
}

1;
