package Term::Table::Util;

use v5.36;

# The original duplicates STDOUT to ask for the size of the terminal, there is none in a page

use Exporter 'import';

our $VERSION   = '0.024';
our @EXPORT_OK = qw(term_size USE_GCS USE_TERM_READKEY USE_TERM_SIZE_ANY uni_length);

use constant { USE_GCS => 0, USE_TERM_READKEY => 0, USE_TERM_SIZE_ANY => 0 };

sub term_size () { $ENV{TABLE_TERM_SIZE} || 80 }

sub uni_length ($string) { length $string }

1;
